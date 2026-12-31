import type { Goal, NormalizedExercise } from "../types/fitness";

/** Categories that make sense as working sets for each goal. Stretches never do. */
const GOAL_CATEGORIES: Record<Goal, string[]> = {
  strength: ["strength", "powerlifting", "olympic weightlifting", "strongman"],
  muscle_gain: ["strength", "powerlifting"],
  general_fitness: ["strength", "cardio", "plyometrics"],
  endurance: ["strength", "cardio", "plyometrics"]
};

export function isSuitableForGoal(exercise: NormalizedExercise, goal: Goal): boolean {
  return (
    GOAL_CATEGORIES[goal].includes(exercise.category) &&
    !exercise.primaryMuscles.includes("neck")
  );
}
