import type { MovementBucket } from "../types/fitness";

const PUSH_MUSCLES = new Set(["chest", "shoulders", "triceps"]);
const PULL_MUSCLES = new Set(["lats", "middle back", "biceps", "traps", "forearms", "neck"]);
const LEGS_MUSCLES = new Set([
  "quadriceps",
  "hamstrings",
  "glutes",
  "calves",
  "abductors",
  "adductors"
]);
const CORE_MUSCLES = new Set(["abdominals", "lower back"]);

export function inferMovementBucket(
  primaryMuscles: string[],
  force: string | null
): MovementBucket {
  for (const muscle of primaryMuscles) {
    const m = muscle.toLowerCase();
    if (LEGS_MUSCLES.has(m)) return "legs";
    if (CORE_MUSCLES.has(m)) return "core";
    if (PUSH_MUSCLES.has(m)) return "push";
    if (PULL_MUSCLES.has(m)) return "pull";
  }

  if (force === "push") return "push";
  if (force === "pull") return "pull";
  return "core";
}
