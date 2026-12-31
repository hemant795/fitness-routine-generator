import { getLevelRank } from "../data/catalogMeta";
import { filterEligibleExercises } from "../filtering/hardFilter";
import { isSuitableForGoal } from "../filtering/goalPool";
import { scoreEligibleExercises } from "../recommender/scorer";
import type {
  CatalogMeta,
  ExerciseFeedbackMap,
  FeedbackRating,
  NormalizedExercise,
  PlannedExercise,
  ScoredExercise,
  Weekday,
  WeeklyPlan
} from "../types/fitness";
import { buildPrescription } from "./prescription";
import { getAdjacentWeekdays, validateWeeklyPlan } from "./weeklyPlanner";

export interface SwapResult {
  updatedPlan: WeeklyPlan;
  swapped: boolean;
  message: string;
}

/**
 * Picks the next best exercise targeting the same primary muscle group
 * inside the hard filters, re-checks consecutive-day recovery (including Sun->Mon)
 * and full weekly plan validation.
 */
export function swapExerciseInPlan(
  plan: WeeklyPlan,
  day: Weekday,
  slotId: string,
  scoredCandidates: ScoredExercise[],
  rating?: FeedbackRating
): SwapResult {
  const targetDay = plan.days.find((d) => d.day === day);
  if (!targetDay) {
    return { updatedPlan: plan, swapped: false, message: "Day not found in plan." };
  }

  const slotIndex = targetDay.exercises.findIndex((e) => e.slotId === slotId);
  if (slotIndex === -1) {
    return { updatedPlan: plan, swapped: false, message: "Exercise slot not found." };
  }

  const currentItem = targetDay.exercises[slotIndex];
  const targetMuscles = new Set(currentItem.exercise.primaryMuscles);
  const sameDayIds = new Set(targetDay.exercises.map((e) => e.exercise.id));

  const [prevDayNum, nextDayNum] = getAdjacentWeekdays(day);
  const prevDay = plan.days.find((d) => d.day === prevDayNum);
  const nextDay = plan.days.find((d) => d.day === nextDayNum);

  const adjacentHardMuscles = new Set<string>([
    ...(prevDay?.exercises.flatMap((e) => e.exercise.primaryMuscles) ?? []),
    ...(nextDay?.exercises.flatMap((e) => e.exercise.primaryMuscles) ?? [])
  ]);

  const otherCardio = targetDay.exercises.some(
    (e) => e.slotId !== slotId && e.exercise.category === "cardio"
  );

  const seen = new Set([...(currentItem.seenIds ?? []), currentItem.exercise.id]);
  const currentRank = getLevelRank(currentItem.exercise.level);

  // Same primary muscle only; feedback may never move difficulty the wrong way.
  const candidates = scoredCandidates.filter((cand) => {
    const ex = cand.exercise;
    if (seen.has(ex.id) || sameDayIds.has(ex.id)) return false;
    if (!isSuitableForGoal(ex, plan.profile.goal)) return false;
    if (otherCardio && ex.category === "cardio") return false;
    if (!ex.primaryMuscles.some((m) => targetMuscles.has(m))) return false;
    if (ex.primaryMuscles.some((m) => adjacentHardMuscles.has(m))) return false;
    if (rating === "too_hard" && getLevelRank(ex.level) > currentRank) return false;
    if (rating === "too_easy" && getLevelRank(ex.level) < currentRank) return false;
    return true;
  });

  // With feedback, prefer a real step down or up before a same-level alternative.
  const step =
    rating &&
    candidates.find((c) =>
      rating === "too_hard"
        ? getLevelRank(c.exercise.level) < currentRank
        : getLevelRank(c.exercise.level) > currentRank
    );
  const replacement = step || candidates[0];

  if (!replacement) {
    return {
      updatedPlan: plan,
      swapped: false,
      message: `No safe alternative found for ${currentItem.exercise.primaryMuscles.join(
        ", "
      )} inside your equipment/level filters and consecutive-day recovery rules.`
    };
  }

  const newItem: PlannedExercise = {
    ...currentItem,
    seenIds: Array.from(seen),
    exercise: replacement.exercise,
    prescription: buildPrescription(
      plan.profile.goal,
      replacement.exercise,
      plan.profile.trainingDays.length
    ),
    score: replacement.finalScore,
    explanation: replacement.explanation
  };

  const updatedDays = plan.days.map((d) => {
    if (d.day !== day) return d;
    const nextExercises = [...d.exercises];
    nextExercises[slotIndex] = newItem;
    return {
      ...d,
      exercises: nextExercises,
      primaryMusclesWorked: Array.from(
        new Set(nextExercises.flatMap((x) => x.exercise.primaryMuscles))
      )
    };
  });

  const candidatePlan: WeeklyPlan = { ...plan, days: updatedDays };
  const validation = validateWeeklyPlan(candidatePlan);
  if (!validation.valid) {
    return {
      updatedPlan: plan,
      swapped: false,
      message: `Swap blocked by safety/recovery rules: ${validation.violations.join(" ")}`
    };
  }

  return {
    updatedPlan: candidatePlan,
    swapped: true,
    message: `Swapped "${currentItem.exercise.name}" → "${replacement.exercise.name}".`
  };
}

/**
 * Records "too_easy" or "too_hard" feedback, re-scores inside hard filters,
 * and swaps the rated exercise to a better-matched easier/harder alternative.
 */
export function applyDifficultyFeedback(
  plan: WeeklyPlan,
  day: Weekday,
  slotId: string,
  rating: FeedbackRating,
  catalog: NormalizedExercise[],
  meta: CatalogMeta,
  currentFeedback: ExerciseFeedbackMap,
  candidates?: ScoredExercise[]
): {
  nextFeedback: ExerciseFeedbackMap;
  swapResult: SwapResult;
} {
  const targetDay = plan.days.find((d) => d.day === day);
  const targetItem = targetDay?.exercises.find((e) => e.slotId === slotId);
  if (!targetItem) {
    return {
      nextFeedback: currentFeedback,
      swapResult: { updatedPlan: plan, swapped: false, message: "Exercise slot not found." }
    };
  }

  const nextFeedback: ExerciseFeedbackMap = {
    ...currentFeedback,
    [targetItem.exercise.id]: rating
  };

  const eligible = filterEligibleExercises(catalog, plan.profile);
  const reScored = candidates ?? scoreEligibleExercises(eligible, plan.profile, meta, nextFeedback);
  const swapResult = swapExerciseInPlan(plan, day, slotId, reScored, rating);

  return { nextFeedback, swapResult };
}
