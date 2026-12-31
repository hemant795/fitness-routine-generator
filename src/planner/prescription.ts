import type { Goal, NormalizedExercise, Prescription } from "../types/fitness";

export function buildPrescription(
  goal: Goal,
  exercise: NormalizedExercise,
  trainingDaysCount: number
): Prescription {
  const isHighFrequency = trainingDaysCount >= 5;
  const isStatic = exercise.force === "static";
  const isCompound = exercise.mechanic === "compound";

  if (exercise.category === "cardio") {
    // All-out moves cannot be held for minutes, so they are done as short intervals.
    if (/burpee|sprint|shuttle|rope jump|jumping jack|high knees|butt kick/i.test(exercise.name)) {
      return { sets: 4, reps: "30s work", restSeconds: 60 };
    }
    return { sets: 1, reps: goal === "endurance" ? "20-30 min" : "10-15 min", restSeconds: 60 };
  }

  let base: Prescription;

  switch (goal) {
    case "strength":
      if (isStatic) {
        base = { sets: 3, reps: "30-45s hold", restSeconds: 90 };
      } else if (isCompound) {
        base = { sets: 4, reps: "4-6 reps", restSeconds: 180 };
      } else {
        base = { sets: 3, reps: "6-8 reps", restSeconds: 120 };
      }
      break;

    case "muscle_gain":
      if (isStatic) {
        base = { sets: 3, reps: "40s hold", restSeconds: 60 };
      } else if (isCompound) {
        base = { sets: 4, reps: "8-10 reps", restSeconds: 90 };
      } else {
        base = { sets: 3, reps: "10-12 reps", restSeconds: 75 };
      }
      break;

    case "general_fitness":
      base = isStatic
        ? { sets: 3, reps: "30-45s hold", restSeconds: 45 }
        : { sets: 3, reps: "10-12 reps", restSeconds: 60 };
      break;

    case "endurance":
      base = isStatic
        ? { sets: 3, reps: "45-60s hold", restSeconds: 30 }
        : { sets: 3, reps: "15-20 reps", restSeconds: 40 };
      break;
  }

  // Lower volume automatically on high-frequency (5-7 day) schedules
  if (isHighFrequency && base.sets > 2) {
    return { ...base, sets: base.sets - 1 };
  }
  return base;
}
