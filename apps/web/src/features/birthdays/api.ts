import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type BirthdayItem = {
  personId: number;
  name: string;
  day: number;
  month: number;
  isToday: boolean;
};

export type BirthdaysResponse = {
  month: number;
  items: BirthdayItem[];
};

/** Aniversariantes do mês na sua congregação (só dia e mês). */
export function useBirthdays(month?: number) {
  return useQuery({
    queryKey: ["birthdays", month ?? "current"],
    queryFn: () => api<BirthdaysResponse>("/birthdays", { query: { month } }),
    staleTime: 10 * 60_000,
  });
}
