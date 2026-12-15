import { CalendarDays, Palette, Plus, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { ExportButton } from "@/components/shared/export-button";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRecitatives } from "@/features/recitatives/api";
import type { Recitative } from "@/lib/api/types";
import {
  bibleReference,
  formatDayMonth,
  genderLabels,
  recitativeGroupLabels,
  todayDateOnly,
} from "@/lib/format";
import {
  canCreateRecitative,
  canManageSheetDesigns,
  isAdmin,
} from "@/lib/permissions";

export function RecitativesPage() {
  const user = useCurrentUser();
  const recitatives = useRecitatives();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const groups = useMemo(() => {
    const today = todayDateOnly();
    const list = recitatives.data ?? [];
    return {
      upcoming: list
        .filter((item) => item.recitative_date.slice(0, 10) >= today)
        .sort(
          (a, b) =>
            a.recitative_date.localeCompare(b.recitative_date) || a.id - b.id,
        ),
      past: list.filter((item) => item.recitative_date.slice(0, 10) < today),
    };
  }, [recitatives.data]);

  const current = groups[tab];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Agenda"
        title="Recitativos"
        description={
          isAdmin(user)
            ? "Recitativos de todas as congregações."
            : `Recitativos da ${user.congregation.name}.`
        }
        actions={
          <>
            {isAdmin(user) && (
              <ExportButton path="/admin/exports/recitatives.xlsx" />
            )}
            {canManageSheetDesigns(user) && (
              <Button asChild variant="outline">
                <Link to="/recitatives/designs">
                  <Palette className="size-4" />
                  Designs de ficha
                </Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link to="/recitatives/print">
                <Printer className="size-4" />
                Imprimir fichas
              </Link>
            </Button>
            {canCreateRecitative(user) && (
              <Button asChild>
                <Link to="/recitatives/new">
                  <Plus className="size-4" />
                  Novo recitativo
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div role="tablist" className="mb-6 flex gap-2">
        {[
          {
            value: "upcoming" as const,
            label: "Próximos",
            count: groups.upcoming.length,
          },
          {
            value: "past" as const,
            label: "Realizados",
            count: groups.past.length,
          },
        ].map((option) => (
          <Button
            key={option.value}
            role="tab"
            size="sm"
            variant={tab === option.value ? "default" : "ghost"}
            aria-selected={tab === option.value}
            onClick={() => setTab(option.value)}
          >
            {option.label} ({option.count})
          </Button>
        ))}
      </div>

      {recitatives.isPending ? (
        <ListSkeleton />
      ) : recitatives.isError ? (
        <QueryError
          error={recitatives.error}
          onRetry={() => recitatives.refetch()}
        />
      ) : current.length === 0 ? (
        <EmptyState
          title={
            tab === "upcoming"
              ? "Nenhum recitativo agendado"
              : "Nenhum recitativo realizado"
          }
          description="Os recitativos cadastrados pela congregação aparecem aqui."
        />
      ) : (
        <div className="space-y-3">
          {current.map((item) => (
            <RecitativeRow
              key={item.id}
              item={item}
              showCongregation={isAdmin(user)}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function RecitativeRow({
  item,
  showCongregation,
}: {
  item: Recitative;
  showCongregation: boolean;
}) {
  const date = formatDayMonth(item.recitative_date.slice(0, 10));
  return (
    <Link to={`/recitatives/${item.id}`} className="block">
      <Card className="border-border/80 py-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <span className="text-lg leading-none font-semibold">
              {date.day}
            </span>
            <span className="text-[11px] font-medium">{date.month}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              {bibleReference(
                item.bible_book,
                item.bible_chapter,
                item.bible_verse,
              )}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {item.name} · {recitativeGroupLabels[item.group_number]}
              {showCongregation && ` · ${item.congregations.name}`}
            </p>
          </div>
          <StatusBadge className="hidden sm:inline-flex">
            {genderLabels[item.gender]}
          </StatusBadge>
          <CalendarDays className="size-4 shrink-0 text-muted-foreground sm:hidden" />
        </CardContent>
      </Card>
    </Link>
  );
}
