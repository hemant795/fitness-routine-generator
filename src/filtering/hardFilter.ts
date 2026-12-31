import { getLevelRank } from "../data/catalogMeta";
import type { Level, NormalizedExercise, UserProfile } from "../types/fitness";

export function isExerciseEligible(
  exercise: NormalizedExercise,
  availableEquipment: string[],
  maxLevel: Level
): boolean {
  // Rule 1: Never treat null (or missing) equipment as "body only".
  if (exercise.equipment === null || exercise.requiredEquipment.length === 0) {
    return false;
  }

  // Rule 2: Level includes user's selected level and below.
  const exRank = getLevelRank(exercise.level);
  const maxRank = getLevelRank(maxLevel);
  if (exRank > maxRank) {
    return false;
  }

  // Rule 3: Every required equipment item (including overrides) must be available.
  const owned = new Set(availableEquipment);
  return exercise.requiredEquipment.every((req) => owned.has(req));
}

export function filterEligibleExercises(
  catalog: NormalizedExercise[],
  profile: Pick<UserProfile, "availableEquipment" | "level">
): NormalizedExercise[] {
  return catalog.filter((ex) =>
    isExerciseEligible(ex, profile.availableEquipment, profile.level)
  );
}
