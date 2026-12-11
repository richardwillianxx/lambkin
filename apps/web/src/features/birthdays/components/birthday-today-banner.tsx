import { Cake } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { useBirthdays } from "@/features/birthdays/api";

function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

/** No celular (sem coluna lateral): faixa no Início só no dia do aniversário. */
export function BirthdayTodayBanner() {
  const birthdays = useBirthdays();
  const today = birthdays.data?.items.filter((item) => item.isToday) ?? [];

  if (today.length === 0) return null;

  return (
    <Card className="mb-5 gap-0 border-primary/30 bg-primary-soft py-0 lg:hidden">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Cake className="size-5" />
        </div>
        <p className="text-sm">
          Hoje é aniversário de{" "}
          <span className="font-semibold">
            {joinNames(today.map((item) => item.name))}
          </span>
          ! 🎉
        </p>
      </CardContent>
    </Card>
  );
}
