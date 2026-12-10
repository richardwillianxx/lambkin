import { StatusBadge } from "@/components/shared/status-badge";
import type { QuizState } from "@/lib/api/types";
import { quizStateLabels } from "@/lib/format";

export function QuizStateBadge({ state }: { state: QuizState }) {
  const tone =
    state === "ACTIVE" ? "success" : state === "DRAFT" ? "warning" : "neutral";
  return <StatusBadge tone={tone}>{quizStateLabels[state]}</StatusBadge>;
}
