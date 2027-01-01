import { filterEligibleExercises } from "../filtering/hardFilter";
import { isSuitableForGoal } from "../filtering/goalPool";
import type {
  NormalizedExercise,
  MovementBucket,
  PlanDay,
  PlannedExercise,
  ScoredExercise,
  UserProfile,
  Weekday,
  WeeklyPlan
} from "../types/fitness";
import { buildPrescription } from "./prescription";

export const WEEKDAY_NAMES: Record<Weekday, string> = {
  0: "Monday",
  1: "Tuesday",
  2: "Wednesday",
  3: "Thursday",
  4: "Friday",
  5: "Saturday",
  6: "Sunday"
};

const ALL_WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const BUCKET_CYCLE: MovementBucket[] = ["push", "pull", "legs", "core"];

export function getAdjacentWeekdays(day: Weekday): [Weekday, Weekday] {
  const prev = ((day + 6) % 7) as Weekday;
  const next = ((day + 1) % 7) as Weekday;
  return [prev, next];
}

export function hasConsecutiveDays(days: Weekday[]): boolean {
  const set = new Set(days);
  return days.some((d) => set.has(((d + 1) % 7) as Weekday));
}

interface DayBlueprint {
  day: Weekday;
  splitLabel: string;
  buckets: MovementBucket[];
  exercisesPerBucket: number;
}

/**
 * Chooses a split and per-day volume that guarantees:
 * 1) Push, pull, legs and core are balanced across the week.
 * 2) Adjacent training days (including Sun -> Mon) never share a bucket.
 * 3) High-frequency schedules lower per-day volume to protect recovery.
 */
export function buildWeekBlueprint(trainingDays: Weekday[]): {
  blueprints: Map<Weekday, DayBlueprint>;
  splitSummary: string;
  volumeNote: string | null;
} {
  const days = Array.from(new Set(trainingDays)).sort((a, b) => a - b);
  const n = days.length;
  const blueprints = new Map<Weekday, DayBlueprint>();

  if (n === 0) {
    return {
      blueprints,
      splitSummary: "No training days selected",
      volumeNote: null
    };
  }

  const consecutive = hasConsecutiveDays(days);

  if (!consecutive) {
    // 1, 2, or 3 non-consecutive days -> Full-body works safely with >= 1 rest day between sessions
    for (const d of days) {
      blueprints.set(d, {
        day: d,
        splitLabel: "Full Body (Push / Pull / Legs / Core)",
        buckets: ["push", "pull", "legs", "core"],
        exercisesPerBucket: 1
      });
    }
    return {
      blueprints,
      splitSummary: `Full-Body Split (${n} non-consecutive day${n > 1 ? "s" : ""})`,
      volumeNote: null
    };
  }

  if (n === 2) {
    blueprints.set(days[0], {
      day: days[0],
      splitLabel: "Upper Body (Push + Pull)",
      buckets: ["push", "pull"],
      exercisesPerBucket: 2
    });
    blueprints.set(days[1], {
      day: days[1],
      splitLabel: "Lower Body & Core (Legs + Core)",
      buckets: ["legs", "core"],
      exercisesPerBucket: 2
    });
    return {
      blueprints,
      splitSummary: "Upper / Lower+Core Split (adapted for consecutive days)",
      volumeNote: "Split changed to Upper / Lower+Core so adjacent days never train the same muscles."
    };
  }

  if (n === 3) {
    // Order starting after a rest day so consecutive pairs never wrap onto the same bucket
    const restDay = ALL_WEEKDAYS.find((d) => !days.includes(d))!;
    const ordered: Weekday[] = [];
    for (let offset = 1; offset <= 7; offset++) {
      const candidate = ((restDay + offset) % 7) as Weekday;
      if (days.includes(candidate)) ordered.push(candidate);
    }

    blueprints.set(ordered[0], {
      day: ordered[0],
      splitLabel: "Push Focus",
      buckets: ["push"],
      exercisesPerBucket: 3
    });
    blueprints.set(ordered[1], {
      day: ordered[1],
      splitLabel: "Pull Focus",
      buckets: ["pull"],
      exercisesPerBucket: 3
    });
    blueprints.set(ordered[2], {
      day: ordered[2],
      splitLabel: "Legs & Core",
      buckets: ["legs", "core"],
      exercisesPerBucket: 2
    });

    return {
      blueprints,
      splitSummary: "Push / Pull / Legs+Core Split (adapted for consecutive days)",
      volumeNote: "Split changed to Push / Pull / Legs+Core to avoid consecutive-day muscle overlap."
    };
  }

  if (n === 7) {
    // 7-day cycle with zero adjacent collisions including Sunday (6) -> Monday (0)
    const seq: MovementBucket[] = ["push", "pull", "legs", "core", "push", "pull", "legs"];
    days.forEach((d, idx) => {
      const bucket = seq[idx];
      blueprints.set(d, {
        day: d,
        splitLabel: `${bucket.charAt(0).toUpperCase() + bucket.slice(1)} Focus (Lower Volume)`,
        buckets: [bucket],
        exercisesPerBucket: 2
      });
    });

    return {
      blueprints,
      splitSummary: "7-Day Rotating Push / Pull / Legs / Core Split",
      volumeNote:
        "7 training days selected (including Sun→Mon wrap). Volume reduced to 2 exercises per day and fewer sets so primary muscles recover."
    };
  }

  // 4, 5, or 6 days with consecutive sessions: break cycle at first rest day
  const restDay = ALL_WEEKDAYS.find((d) => !days.includes(d))!;
  const ordered: Weekday[] = [];
  for (let offset = 1; offset <= 7; offset++) {
    const candidate = ((restDay + offset) % 7) as Weekday;
    if (days.includes(candidate)) ordered.push(candidate);
  }

  const exercisesPerBucket = n >= 5 ? 2 : 3;
  ordered.forEach((d, idx) => {
    const bucket = BUCKET_CYCLE[idx % 4];
    blueprints.set(d, {
      day: d,
      splitLabel: `${bucket.charAt(0).toUpperCase() + bucket.slice(1)} Focus`,
      buckets: [bucket],
      exercisesPerBucket
    });
  });

  return {
    blueprints,
    splitSummary: `${n}-Day Rotating Push / Pull / Legs / Core Split`,
    volumeNote:
      n >= 5
        ? `High-frequency (${n} days/week) detected: volume lowered to 2 exercises/day and reduced sets to protect recovery.`
        : "Rotating split used to protect consecutive training days (including Sunday→Monday)."
  };
}

export interface PlanValidationResult {
  valid: boolean;
  violations: string[];
}

export function validateWeeklyPlan(plan: WeeklyPlan): PlanValidationResult {
  const violations: string[] = [];
  const eligibleCheckProfile = plan.profile;

  const dayMap = new Map<Weekday, PlanDay>();
  for (const d of plan.days) {
    dayMap.set(d.day, d);
  }

  // 1. Check hard filter compliance on every exercise
  for (const day of plan.days) {
    for (const item of day.exercises) {
      const passed = filterEligibleExercises([item.exercise], eligibleCheckProfile).length === 1;
      if (!passed) {
        violations.push(
          `Filter violation on ${day.dayName}: "${item.exercise.name}" does not match equipment/level.`
        );
      }
    }
  }

  // 2. Check consecutive-day primary muscle rule including Sunday -> Monday
  for (const day of plan.days) {
    if (day.isRestDay || day.exercises.length === 0) continue;
    const nextDayNum = ((day.day + 1) % 7) as Weekday;
    const nextDay = dayMap.get(nextDayNum);
    if (!nextDay || nextDay.isRestDay || nextDay.exercises.length === 0) continue;

    const todayMuscles = new Set(day.exercises.flatMap((e) => e.exercise.primaryMuscles));
    const overlap = nextDay.exercises
      .flatMap((e) => e.exercise.primaryMuscles)
      .filter((m) => todayMuscles.has(m));

    if (overlap.length > 0) {
      const uniqueOverlap = Array.from(new Set(overlap)).join(", ");
      violations.push(
        `Consecutive-day primary muscle overlap (${day.dayName} → ${nextDay.dayName}): ${uniqueOverlap}.`
      );
    }
  }

  // 3. Check balance when >= 2 training days
  const trainingDays = plan.days.filter((d) => !d.isRestDay);
  if (trainingDays.length >= 2) {
    const presentBuckets = new Set(
      trainingDays.flatMap((d) => d.exercises.map((e) => e.bucket))
    );
    for (const required of BUCKET_CYCLE) {
      if (!presentBuckets.has(required)) {
        violations.push(`Unbalanced week: missing "${required}" exercises.`);
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations
  };
}

/** Shrugs (traps only) do not count as back work. */
const BACK_MUSCLES = new Set(["lats", "middle back"]);

function trainsBack(exercise: NormalizedExercise): boolean {
  return (
    exercise.category !== "cardio" &&
    exercise.primaryMuscles.some((m) => BACK_MUSCLES.has(m))
  );
}

export function assembleWeeklyPlan(
  profile: UserProfile,
  scoredCandidates: ScoredExercise[],
  mode: "recommender" | "random_baseline"
): WeeklyPlan {
  scoredCandidates = scoredCandidates.filter((c) => isSuitableForGoal(c.exercise, profile.goal));
  const basePlan: WeeklyPlan = {
    id: `${mode}-${Date.now()}`,
    createdAt: new Date().toISOString(),
    profile,
    mode,
    splitSummary: "",
    volumeNote: null,
    days: [],
    warnings: [],
    error: null
  };

  if (profile.trainingDays.length === 0) {
    return {
      ...basePlan,
      error: "Select at least one training weekday to generate a plan."
    };
  }

  if (profile.availableEquipment.length === 0) {
    return {
      ...basePlan,
      error: "Select at least one equipment option to generate a plan."
    };
  }

  if (scoredCandidates.length === 0) {
    return {
      ...basePlan,
      error:
        "No exercises match your equipment and difficulty level filters. Add equipment or raise your difficulty level."
    };
  }

  const { blueprints, splitSummary, volumeNote } = buildWeekBlueprint(profile.trainingDays);
  basePlan.splitSummary = splitSummary;
  basePlan.volumeNote = volumeNote;

  // Verify each required bucket has at least one candidate inside hard filters
  const requiredBuckets = new Set<MovementBucket>();
  for (const bp of blueprints.values()) {
    for (const b of bp.buckets) requiredBuckets.add(b);
  }

  const missingBuckets: MovementBucket[] = [];
  for (const b of requiredBuckets) {
    if (!scoredCandidates.some((c) => c.exercise.bucket === b)) {
      missingBuckets.push(b);
    }
  }

  if (missingBuckets.length > 0) {
    return {
      ...basePlan,
      error: `Cannot build a balanced plan within your hard filters: 0 eligible exercises found for [${missingBuckets.join(
        ", "
      )}]. Add a pull-up bar, bands or dumbbells. Without equipment the dataset has no strength exercise for pulling.`
    };
  }

  // Track primary muscles per day and weekly usage count for variety
  const dayPrimaryMuscles = new Map<Weekday, Set<string>>();
  for (const d of ALL_WEEKDAYS) dayPrimaryMuscles.set(d, new Set());
  const weeklyUseCount = new Map<string, number>();

  const daysByNum = new Map<Weekday, PlanDay>();

  for (const d of ALL_WEEKDAYS) {
    const bp = blueprints.get(d);
    if (!bp) {
      daysByNum.set(d, {
        day: d,
        dayName: WEEKDAY_NAMES[d],
        isRestDay: true,
        splitLabel: "Rest & Recovery",
        buckets: [],
        exercises: [],
        primaryMusclesWorked: []
      });
      continue;
    }

    const [prevDay, nextDay] = getAdjacentWeekdays(d);
    const forbiddenMuscles = new Set<string>([
      ...(dayPrimaryMuscles.get(prevDay) ?? []),
      ...(dayPrimaryMuscles.get(nextDay) ?? [])
    ]);

    const chosenForDay: PlannedExercise[] = [];
    const warningsForDay: string[] = [];

    for (const bucket of bp.buckets) {
      let targetCount = bp.exercisesPerBucket;

      // Try placing targetCount exercises; if pool is tight, lower volume to >=1 if possible
      for (let slot = 0; slot < targetCount; slot++) {
        const alreadyOnDay = new Set(chosenForDay.map((x) => x.exercise.id));
        // One cardio block per day, so a session never stacks two long efforts.
        const hasCardio = chosenForDay.some((x) => x.exercise.category === "cardio");

        const fits = (cand: ScoredExercise) =>
          cand.exercise.bucket === bucket &&
          !alreadyOnDay.has(cand.exercise.id) &&
          !(hasCardio && cand.exercise.category === "cardio") &&
          cand.exercise.primaryMuscles.length > 0 &&
          // Strict consecutive-day rule including Sun -> Mon
          !cand.exercise.primaryMuscles.some((m) => forbiddenMuscles.has(m));
        const isUnused = (cand: ScoredExercise) =>
          (weeklyUseCount.get(cand.exercise.id) ?? 0) === 0;

        // The first pull slot of a day should train the back, not only arms or traps.
        const needsBack =
          bucket === "pull" && !chosenForDay.some((x) => trainsBack(x.exercise));
        const backPick = needsBack
          ? scoredCandidates.find(
              (cand) => trainsBack(cand.exercise) && fits(cand) && isUnused(cand)
            ) ?? scoredCandidates.find((cand) => trainsBack(cand.exercise) && fits(cand))
          : undefined;

        // Prefer unused exercises this week before repeating
        const selected =
          backPick ??
          scoredCandidates.find((cand) => fits(cand) && isUnused(cand)) ??
          scoredCandidates.find(fits);
        if (!selected) {
          if (slot === 0) {
            return {
              ...basePlan,
              error: `Cannot assign a "${bucket}" exercise on ${WEEKDAY_NAMES[d]} without violating consecutive-day muscle recovery (including Sunday→Monday). Try fewer consecutive days or more equipment.`
            };
          }
          warningsForDay.push(
            `Volume lowered on ${WEEKDAY_NAMES[d]} (${bucket}) to preserve recovery and variety.`
          );
          break;
        }

        for (const m of selected.exercise.primaryMuscles) {
          dayPrimaryMuscles.get(d)!.add(m);
        }
        weeklyUseCount.set(
          selected.exercise.id,
          (weeklyUseCount.get(selected.exercise.id) ?? 0) + 1
        );

        chosenForDay.push({
          slotId: `${d}-${bucket}-${slot}`,
          bucket,
          exercise: selected.exercise,
          prescription: buildPrescription(
            profile.goal,
            selected.exercise,
            profile.trainingDays.length
          ),
          score: selected.finalScore,
          explanation: selected.explanation,
          isBaselineRandom: mode === "random_baseline"
        });
      }
    }

    basePlan.warnings.push(...warningsForDay);

    daysByNum.set(d, {
      day: d,
      dayName: WEEKDAY_NAMES[d],
      isRestDay: false,
      splitLabel: bp.splitLabel,
      buckets: bp.buckets,
      exercises: chosenForDay,
      primaryMusclesWorked: Array.from(dayPrimaryMuscles.get(d)!)
    });
  }

  basePlan.days = ALL_WEEKDAYS.map((d) => daysByNum.get(d)!);
  basePlan.warnings = Array.from(new Set(basePlan.warnings));

  const validation = validateWeeklyPlan(basePlan);
  if (!validation.valid) {
    return {
      ...basePlan,
      error: `Rule check failed: ${validation.violations.join(" ")}`
    };
  }

  return basePlan;
}
