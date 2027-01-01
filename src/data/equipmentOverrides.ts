import type { RawExercise } from "../types/fitness";

export interface EquipmentOverrideRule {
  id: string;
  description: string;
  pattern: RegExp;
  extraEquipment: string[];
}

/**
 * Editable exact ID overrides for "body only" exercises that require
 * extra equipment (pull-up bar, dip bar, bench, box, wall, etc.).
 * Add or remove exercise IDs here as needed.
 */
export const EXACT_EQUIPMENT_OVERRIDES: Record<string, string[]> = {
  Pullups: ["pull-up bar"],
  "Chin-Up": ["pull-up bar"],
  "Wide-Grip_Rear_Pull-Up": ["pull-up bar"],
  "Hanging_Leg_Raise": ["pull-up bar"],
  "Hanging_Pike": ["pull-up bar"],
  "Dips_-_Triceps_Version": ["dip bar"],
  "Dips_-_Chest_Version": ["dip bar"],
  "Decline_Push-Up": ["bench"],
  "Incline_Push-Up": ["bench"],
  "Bench_Dips": ["bench"]
};

/**
 * Editable keyword rules applied ONLY when exercise.equipment === "body only"
 * (and never when equipment is null).
 */
export const EQUIPMENT_OVERRIDE_RULES: EquipmentOverrideRule[] = [
  {
    id: "pullup-bar",
    description: "Pull-ups, chin-ups, muscle-ups, and hanging leg raises need a pull-up bar",
    pattern: /\b(pull[-\s]?up|chin[-\s]?up|muscle[-\s]?up|hanging\b|toes to bar|kipping)\b/i,
    extraEquipment: ["pull-up bar"]
  },
  {
    id: "dip-bar",
    description: "Parallel bar dips and chest/triceps dips need dip bars (excluding bench dips)",
    pattern: /\b(dip|dips)\b/i,
    extraEquipment: ["dip bar"]
  },
  {
    id: "bench-support",
    description: "Incline/decline push-ups, step-ups, and bench dips need a bench or sturdy step",
    pattern: /\b(bench|incline push|decline push|step[-\s]?up|elevated|bulgarian)\b/i,
    extraEquipment: ["bench"]
  },
  {
    id: "inverted-bar",
    description: "Inverted rows / body rows require a bar or rack",
    pattern: /\b(inverted row|body row)\b/i,
    extraEquipment: ["pull-up bar"]
  },
  {
    id: "box-jump",
    description: "Box jumps and depth jumps require a plyo box or sturdy platform",
    pattern: /\bbox\b/i,
    extraEquipment: ["box / step"]
  }
];

/**
 * Rules for ALL equipment types, read from the instructions. The dataset lists one
 * item per exercise, so a barbell bench press says only "barbell".
 * A false positive only hides an exercise; a false negative breaks a success target.
 */
export const INSTRUCTION_RULES: Array<{ pattern: RegExp; tag: string }> = [
  { pattern: /\bbench\b(?![-\s]?press)|\bchair\b/i, tag: "bench" },
  { pattern: /\b(pull[-\s]?up|chin[-\s]?up|chinning) bar\b/i, tag: "pull-up bar" },
  { pattern: /\bpartner\b|\bspotter (will|should) (hold|apply|push|pull)/i, tag: "partner" },
  { pattern: /\b(squat|power) rack\b|\brack\b.*\bbar(bell)?\b/i, tag: "rack" },
  { pattern: /\b(plyo(metric)? )?box\b/i, tag: "box / step" },
  { pattern: /\b(exercise|stability|swiss) ball\b/i, tag: "exercise ball" }
];

export function resolveOverrideTags(exercise: RawExercise): string[] {
  // Never treat null equipment as "body only"
  if (exercise.equipment === null) return [];

  const tags = new Set<string>(EXACT_EQUIPMENT_OVERRIDES[exercise.id] ?? []);
  const name = exercise.name;
  const text = exercise.instructions.join(" ");

  for (const { pattern, tag } of INSTRUCTION_RULES) {
    if (pattern.test(text)) tags.add(tag);
  }
  if (/\bbench\b|\bincline\b|\bdecline\b|preacher|step[-\s]?ups?/i.test(name)) tags.add("bench");
  if (/\bwith bands\b/i.test(name) && exercise.equipment !== "bands") tags.add("bands");
  if (/\bchains\b/i.test(name)) tags.add("chains");

  if (exercise.equipment === "body only") {
    const isBenchDip = /\bbench\s+dip/i.test(name);
    for (const rule of EQUIPMENT_OVERRIDE_RULES) {
      if (rule.id === "dip-bar" && isBenchDip) continue;
      if (rule.pattern.test(name)) rule.extraEquipment.forEach((item) => tags.add(item));
    }
  }
  return Array.from(tags).sort();
}
