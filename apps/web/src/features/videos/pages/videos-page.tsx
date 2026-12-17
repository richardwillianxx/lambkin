import { ArrowUpDown, Baby, Plus, Sparkles, Tags } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useAppearance } from "@/app/providers/use-appearance";
import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { SearchInput } from "@/components/shared/search-input";
import { Button } from "@/components/ui/button";
import {
  useVideoCategories,
  useVideos,
  type Video,
  type VideoTab,
} from "@/features/videos/api";
import { CategoriesDialog } from "@/features/videos/components/categories-dialog";
import { VideoCard } from "@/features/videos/components/video-card";
import { VideoPlayerDialog } from "@/features/videos/components/video-player-dialog";
import { canPostForCongregation } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 24;

const tabs: { value: VideoTab; label: string; icon: typeof Sparkles }[] = [
  { value: "recommended", label: "Recomendados", icon: Sparkles },
  { value: "children", label: "Para crianças", icon: Baby },
];

type Filters = {
  tab: VideoTab;
  categoryId?: number;
  search: string;
  page: number;
};

export function VideosPage() {
  const user = useCurrentUser();
  const { experienceMode } = useAppearance();
  const canManage = canPostForCongregation(user);

  // No Modo Jovem a tela já abre em "Para crianças".
  const [filters, setFilters] = useState<Filters>({
    tab: experienceMode === "CHILD" ? "children" : "recommended",
    search: "",
    page: 1,
  });
  const [playing, setPlaying] = useState<Video | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const videos = useVideos({ ...filters, limit: PAGE_SIZE });
  const categories = useVideoCategories();

  // Filtros novos sempre voltam para a página 1.
  const update = (next: Partial<Omit<Filters, "page">>) =>
    setFilters((current) => ({ ...current, ...next, page: 1 }));

  const usedCategories = (categories.data ?? []).filter(
    (category) => category.videoCount > 0,
  );

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Vídeos"
        description="Histórias bíblicas, hinos e outros vídeos recomendados pela congregação."
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setCategoriesOpen(true)}>
                <Tags className="size-4" />
                Categorias
              </Button>
              <Button asChild variant="outline">
                <Link to="/videos/organize">
                  <ArrowUpDown className="size-4" />
                  Organizar
                </Link>
              </Button>
              <Button asChild>
                <Link to="/videos/new">
                  <Plus className="size-4" />
                  Novo vídeo
                </Link>
              </Button>
            </div>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2" role="tablist" aria-label="Público">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filters.tab === tab.value}
              onClick={() => update({ tab: tab.value })}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                filters.tab === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted",
              )}
            >
              <tab.icon className="size-4" />
              {tab.label}
            </button>
          ))}
        </div>
        <div className="sm:w-72">
          <SearchInput
            value={filters.search}
            onChange={(search) => update({ search })}
            placeholder="Buscar vídeo"
          />
        </div>
      </div>

      {usedCategories.length > 0 && (
        <div
          className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1"
          aria-label="Filtrar por categoria"
        >
          <CategoryChip
            active={!filters.categoryId}
            onClick={() => update({ categoryId: undefined })}
          >
            Todas
          </CategoryChip>
          {usedCategories.map((category) => (
            <CategoryChip
              key={category.id}
              active={filters.categoryId === category.id}
              onClick={() => update({ categoryId: category.id })}
            >
              {category.name}
            </CategoryChip>
          ))}
        </div>
      )}

      {videos.isPending ? (
        <ListSkeleton />
      ) : videos.isError ? (
        <QueryError error={videos.error} onRetry={() => videos.refetch()} />
      ) : videos.data.items.length === 0 ? (
        <EmptyState
          title={
            filters.search || filters.categoryId
              ? "Nenhum vídeo com esses filtros"
              : "Nenhum vídeo por aqui ainda"
          }
          description={
            canManage
              ? "Cole um link do YouTube em “Novo vídeo” para recomendar à congregação."
              : "Quando o Ministério ou o Auxiliar recomendar vídeos, eles aparecem aqui."
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {videos.data.items.map((video) => (
              <VideoCard key={video.id} video={video} onPlay={setPlaying} />
            ))}
          </div>
          {videos.data.totalPages > 1 && (
            <PaginationBar
              page={videos.data.page}
              totalPages={videos.data.totalPages}
              total={videos.data.total}
              noun={["vídeo", "vídeos"]}
              onPageChange={(page) =>
                setFilters((current) => ({ ...current, page }))
              }
            />
          )}
        </>
      )}

      <VideoPlayerDialog video={playing} onClose={() => setPlaying(null)} />
      {canManage && (
        <CategoriesDialog
          open={categoriesOpen}
          onOpenChange={setCategoriesOpen}
        />
      )}
    </PageContainer>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-8 shrink-0 rounded-full border px-3 text-sm transition-colors",
        active
          ? "border-primary bg-primary-soft font-medium text-primary"
          : "border-border bg-surface hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
