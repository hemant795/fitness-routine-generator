import { filterEligibleExercises } from "../filtering/hardFilter";
import { assembleWeeklyPlan, validateWeeklyPlan } from "../planner/weeklyPlanner";
import { scoreEligibleExercises } from "../recommender/scorer";
import type {
  CatalogMeta,
  NormalizedExercise,
  TestProfile,
  TestRunResult
} from "../types/fitness";

export const EDGE_CASE_TEST_PROFILES: TestProfile[] = [
  {
    id: "tp-01-bodyweight-beginner-3d",
    name: "1. Bodyweight Only (Beginner, 3 Non-Consecutive Days)",
    description: "No pulling exercise exists without a bar, so the app must say so clearly.",
    profile: {
      goal: "general_fitness",
      level: "beginner",
      availableEquipment: ["body only"],
      trainingDays: [0, 2, 4]
    },
    expectSuccess: false,
    expectedErrorSubstring: "Cannot build a balanced plan"
  },
  {
    id: "tp-02-single-day",
    name: "2. 1 Day/Week Minimal Schedule",
    description: "Single training day (Wednesday) full-body balance.",
    profile: {
      goal: "strength",
      level: "beginner",
      availableEquipment: ["body only", "dumbbell"],
      trainingDays: [2]
    },
    expectSuccess: true
  },
  {
    id: "tp-03-seven-days",
    name: "3. 7 Days/Week (All Days + Sun→Mon Wrap)",
    description: "Every day active; must rotate splits and never hit same primary muscle back-to-back including Sunday→Monday.",
    profile: {
      goal: "muscle_gain",
      level: "intermediate",
      availableEquipment: ["body only", "dumbbell", "barbell"],
      trainingDays: [0, 1, 2, 3, 4, 5, 6]
    },
    expectSuccess: true
  },
  {
    id: "tp-04-expert-single-equipment-kb",
    name: "4. Expert With 1 Piece of Equipment (Kettlebells Only)",
    description: "Tests expert level filtering with only kettlebells.",
    profile: {
      goal: "endurance",
      level: "expert",
      availableEquipment: ["kettlebells"],
      trainingDays: [0, 2, 4]
    },
    expectSuccess: true
  },
  {
    id: "tp-05-expert-single-equipment-db",
    name: "5. Expert With 1 Piece of Equipment (Dumbbell Only, 4 Days)",
    description: "Tests expert level with dumbbells only on consecutive + rest mix.",
    profile: {
      goal: "muscle_gain",
      level: "expert",
      availableEquipment: ["dumbbell"],
      trainingDays: [0, 1, 3, 4]
    },
    expectSuccess: true
  },
  {
    id: "tp-06-sun-mon-wrap-2d",
    name: "6. Weekend-to-Monday Wrap (Sat, Sun, Mon)",
    description: "Explicitly tests Saturday→Sunday→Monday consecutive wrap-around.",
    profile: {
      goal: "strength",
      level: "intermediate",
      availableEquipment: ["barbell", "body only", "bench"],
      trainingDays: [5, 6, 0]
    },
    expectSuccess: true
  },
  {
    id: "tp-07-consecutive-2d",
    name: "7. 2 Consecutive Days (Sun + Mon)",
    description: "Must switch from Full-Body to Upper/Lower+Core.",
    profile: {
      goal: "general_fitness",
      level: "beginner",
      availableEquipment: ["body only", "bands"],
      trainingDays: [6, 0]
    },
    expectSuccess: true
  },
  {
    id: "tp-08-6-days-endurance",
    name: "8. 6 Consecutive Days Endurance",
    description: "Mon–Sat high frequency should lower volume and prevent consecutive primary muscle overlap.",
    profile: {
      goal: "endurance",
      level: "intermediate",
      availableEquipment: ["body only", "kettlebells", "pull-up bar"],
      trainingDays: [0, 1, 2, 3, 4, 5]
    },
    expectSuccess: true
  },
  {
    id: "tp-09-home-barbell-rack",
    name: "9. Strength Powerlifting Focus (Barbell + Bench)",
    description: "Intermediate strength plan with barbell, bench, and body only.",
    profile: {
      goal: "strength",
      level: "intermediate",
      availableEquipment: ["barbell", "body only", "bench"],
      trainingDays: [0, 2, 4, 5]
    },
    expectSuccess: true
  },
  {
    id: "tp-10-cable-machine-gym",
    name: "10. Gym Machine & Cable Hypertrophy",
    description: "Beginner muscle gain with cable and machine only.",
    profile: {
      goal: "muscle_gain",
      level: "beginner",
      availableEquipment: ["cable", "machine"],
      trainingDays: [1, 3, 5]
    },
    expectSuccess: true
  },
  {
    id: "tp-11-impossible-narrow-ezbar",
    name: "11. Narrow Equipment Failure Case (E-Z Curl Bar Only)",
    description: "Must fail gracefully with a clear message rather than inventing exercises or relaxing filters.",
    profile: {
      goal: "muscle_gain",
      level: "beginner",
      availableEquipment: ["e-z curl bar"],
      trainingDays: [0, 2, 4]
    },
    expectSuccess: false,
    expectedErrorSubstring: "Cannot build a balanced plan"
  },
  {
    id: "tp-12-empty-days-failure",
    name: "12. Zero Training Days Failure Case",
    description: "Must return an explicit error message when no training days are picked.",
    profile: {
      goal: "general_fitness",
      level: "beginner",
      availableEquipment: ["body only"],
      trainingDays: []
    },
    expectSuccess: false,
    expectedErrorSubstring: "Select at least one training weekday"
  }
];

export function runTestProfileSuite(
  catalog: NormalizedExercise[],
  meta: CatalogMeta,
  profiles: TestProfile[] = EDGE_CASE_TEST_PROFILES
): TestRunResult[] {
  return profiles.map((tp) => {
    const start = performance.now();
    const eligible = filterEligibleExercises(catalog, tp.profile);
    const scored = scoreEligibleExercises(eligible, tp.profile, meta, {});
    const plan = assembleWeeklyPlan(tp.profile, scored, "recommender");
    const elapsed = performance.now() - start;

    const checks: Array<{ label: string; passed: boolean; detail: string }> = [];

    // Check 1: Latency < 3000ms
    checks.push({
      label: "Generation latency < 3000ms",
      passed: elapsed < 3000,
      detail: `${elapsed.toFixed(1)} ms`
    });

    if (tp.expectSuccess) {
      checks.push({
        label: "Plan generated without error",
        passed: plan.error === null,
        detail: plan.error ?? "OK"
      });

      const validation = validateWeeklyPlan(plan);
      checks.push({
        label: "100% hard filter & consecutive-day recovery invariant",
        passed: validation.valid,
        detail: validation.valid ? "All rules satisfied" : validation.violations.join("; ")
      });

      // Verify no null-equipment exercise leaked in
      const leakedNull = plan.days.some((d) =>
        d.exercises.some((e) => e.exercise.equipment === null)
      );
      checks.push({
        label: "No null-equipment exercises leaked",
        passed: !leakedNull,
        detail: leakedNull ? "Found null equipment!" : "0 null-equipment exercises"
      });
    } else {
      const hasExpectedErr =
        plan.error !== null &&
        (!tp.expectedErrorSubstring || plan.error.includes(tp.expectedErrorSubstring));
      checks.push({
        label: "Reports explicit failure without relaxing filters",
        passed: hasExpectedErr,
        detail: plan.error ?? "Expected an error but succeeded"
      });
    }

    const passed = checks.every((c) => c.passed);

    return {
      profileId: tp.id,
      name: tp.name,
      description: tp.description,
      passed,
      durationMs: elapsed,
      checks,
      error: plan.error
    };
  });
}
