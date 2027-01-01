import type { Level, NormalizedExercise } from "../types/fitness";

/** Widely taught movements a new lifter is likely to recognise. Edit to taste. */
export const STAPLE_IDS: ReadonlySet<string> = new Set([
  "Pushups", "Push-Up_Wide", "Incline_Push-Up", "Bench_Dips", "Dumbbell_Bench_Press",
  "Barbell_Bench_Press_-_Medium_Grip", "Standing_Dumbbell_Press", "Seated_Dumbbell_Press",
  "Standing_Military_Press", "Side_Lateral_Raise", "Dumbbell_Flyes", "Triceps_Pushdown",
  "Bent_Over_Two-Dumbbell_Row", "One-Arm_Dumbbell_Row", "One-Arm_Kettlebell_Row",
  "Dumbbell_Incline_Row", "Bent_Over_Barbell_Row", "Seated_Cable_Rows",
  "Wide-Grip_Lat_Pulldown", "Inverted_Row", "Pullups", "Chin-Up", "Band_Pull_Apart",
  "Dumbbell_Bicep_Curl", "Hammer_Curls",
  "Bodyweight_Squat", "Dumbbell_Squat", "Goblet_Squat", "Barbell_Squat", "Leg_Press",
  "Bodyweight_Walking_Lunge", "Dumbbell_Lunges", "Dumbbell_Rear_Lunge", "Dumbbell_Step_Ups",
  "Butt_Lift_Bridge", "Romanian_Deadlift", "Stiff-Legged_Dumbbell_Deadlift",
  "Barbell_Deadlift", "Leg_Extensions", "Lying_Leg_Curls", "Standing_Calf_Raises",
  "Standing_Dumbbell_Calf_Raise",
  "Plank", "Side_Bridge", "Crunches", "Reverse_Crunch", "Dead_Bug", "Sit-Up", "3_4_Sit-Up",
  "Air_Bike", "Mountain_Climbers"
]);

const BONUS: Record<Level, number> = { beginner: 0.2, intermediate: 0.08, expert: 0 };

export function stapleBonus(exercise: NormalizedExercise, userLevel: Level): number {
  return STAPLE_IDS.has(exercise.id) ? BONUS[userLevel] : 0;
}
