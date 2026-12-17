import type { ReminderPrefs } from "@/features/agenda/api";
import { categoryLabels } from "@/features/agenda/event-labels";

const ALL_CATEGORIES = Object.keys(categoryLabels).length;

/** Frase curta: "1 dia e 1 hora antes · Culto e Ensaio". */
export function describeReminderPrefs(prefs: ReminderPrefs) {
  const when = [
    prefs.week && "1 semana",
    prefs.day && "1 dia",
    prefs.hour && "1 hora",
  ].filter(Boolean) as string[];
  if (!when.length || !prefs.categories.length) {
    return "Lembretes da agenda desligados.";
  }
  const whenText = `${joinPt(when)} antes`;
  const what =
    prefs.categories.length === ALL_CATEGORIES
      ? "todos os eventos"
      : joinPt(prefs.categories.map((category) => categoryLabels[category]));
  return `Lembrete no sininho ${whenText} · ${what}.`;
}

function joinPt(items: string[]) {
  return items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}
