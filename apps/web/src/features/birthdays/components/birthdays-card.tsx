import { Cake } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBirthdays } from "@/features/birthdays/api";
import { cn } from "@/lib/utils";

const COLLAPSED = 6;

const monthNames = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function monthName(month: number) {
  return monthNames[month - 1] ?? "";
}

/** Aniversariantes do mês (coluna lateral do Início). */
export function BirthdaysCard() {
  const birthdays = useBirthdays();
  const [expanded, setExpanded] = useState(false);

  if (birthdays.isPending)
    return <Skeleton className="h-[140px] rounded-2xl" />;
  if (birthdays.isError || birthdays.data.items.length === 0) return null;

  const { month, items } = birthdays.data;
  const today = new Date().getDate();
  // Hoje primeiro, depois os próximos dias, e por fim os que já passaram.
  const ordered = [
    ...items.filter((item) => item.isToday),
    ...items.filter((item) => !item.isToday && item.day >= today),
    ...items.filter((item) => !item.isToday && item.day < today),
  ];
  const visible = expanded ? ordered : ordered.slice(0, COLLAPSED);

  return (
    <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Cake className="size-[17px]" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Aniversariantes</p>
            <p className="text-sm font-semibold capitalize">
              {monthName(month)}
            </p>
          </div>
        </div>

        <ul className="space-y-1">
          {visible.map((item) => (
            <li
              key={item.personId}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2 py-1.5",
                item.isToday && "bg-primary-soft",
                !item.isToday && item.day < today && "opacity-60",
              )}
            >
              <UserAvatar name={item.name} seed={item.personId} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm">
                {item.name}
              </span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  item.isToday
                    ? "font-semibold text-primary"
                    : "text-muted-foreground",
                )}
              >
                {item.isToday ? "Hoje 🎉" : String(item.day).padStart(2, "0")}
              </span>
            </li>
          ))}
        </ul>

        {ordered.length > COLLAPSED && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="mt-2 px-2 text-sm font-medium text-primary hover:underline"
          >
            {expanded ? "Ver menos" : `Ver todos (${ordered.length})`}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
