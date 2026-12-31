export function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Formats ["barbell", "bench"] -> "Barbell, bench" */
export function formatCommaList(items: string[]): string {
  if (items.length === 0) return "None";
  return items
    .map((item, idx) => {
      const clean = item.trim().toLowerCase();
      return idx === 0 ? capitalizeFirst(clean) : clean;
    })
    .join(", ");
}

/** Formats standalone option label -> "Body only", "E-Z curl bar", "Pull-up bar" */
export function formatOptionLabel(item: string): string {
  const trimmed = item.trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase() === "e-z curl bar") return "E-Z curl bar";
  return capitalizeFirst(trimmed.toLowerCase());
}

const GOAL_LABELS: Record<string, string> = {
  strength: "Strength",
  muscle_gain: "Muscle gain",
  general_fitness: "General fitness",
  endurance: "Endurance"
};

export function formatGoalLabel(goal: string): string {
  return GOAL_LABELS[goal] ?? capitalizeFirst(goal.replace(/_/g, " "));
}

/** Plain-language display cleanup for stored explanations after blind reveal */
export function formatPlainExplanation(raw: string): string {
  return raw
    .replace(/\s*\(cosine\s+\d+%\)/gi, "")
    .replace(/Selected for ([^:]+):/i, "Matched $1 goal:")
    .replace(
      /Selected within your equipment and difficulty filters for comparison\./i,
      "Picked randomly from exercises matching your equipment and level."
    )
    .trim();
}

export function formatPlainCheckLabel(label: string): string {
  return label.replace(/null-equipment/gi, "unknown-equipment");
}

/** Splits "8-10 reps" into a large headline "4×8-10" and its unit "sets × reps". */
export function formatPrescription(p: { sets: number; reps: string }): {
  headline: string;
  unit: string;
} {
  const amount = p.reps.replace(/\s*(reps|hold|min)$/i, "");
  if (p.reps.endsWith("min")) return { headline: amount, unit: "minutes" };
  if (p.reps.endsWith("hold")) {
    return { headline: `${p.sets}×${amount}`, unit: "sets × hold time" };
  }
  if (p.reps.endsWith("work")) {
    return { headline: `${p.sets}×${amount.replace(/\s*work$/, "")}`, unit: "rounds × work time" };
  }
  return { headline: `${p.sets}×${amount}`, unit: "sets × reps" };
}
