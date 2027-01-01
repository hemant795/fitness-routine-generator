import type {
  BlindRatingRecord,
  ExerciseFeedbackMap,
  UserProfile,
  WeeklyPlan
} from "../types/fitness";
import type { Completion } from "./progress";
import {
  isCompletion,
  isComparison,
  isFeedback,
  isPlan,
  isProfile,
  isRating
} from "./validate";

const KEYS = {
  profile: "frg_profile_v1",
  plan: "frg_plan_v2",
  feedback: "frg_feedback_v1",
  ratings: "frg_blind_ratings_v1"
};

/** Keeps a copy of rejected data, so a later save does not destroy it. */
function setAside(key: string, raw: string): void {
  try {
    window.localStorage.setItem(`${key}_damaged`, raw);
  } catch {
    // Nothing more can be done in a restricted browser mode.
  }
}

function safeRead<T>(key: string, fallback: T, isValid: (value: unknown) => boolean): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      const value: unknown = JSON.parse(raw);
      if (value === null) return fallback;
      if (isValid(value)) return value as T;
    } catch {
      // Not valid JSON; handled below.
    }
    setAside(key, raw);
    return fallback;
  } catch {
    return fallback;
  }
}

/** Keeps the good entries of a saved list and drops the rest. */
function safeReadList<T>(key: string, isItem: (value: unknown) => value is T): T[] {
  const list = safeRead<unknown[]>(key, [], Array.isArray);
  const good = list.filter(isItem);
  if (good.length !== list.length) setAside(key, JSON.stringify(list));
  return good;
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage errors in restricted browser modes
  }
}

export const DEFAULT_PROFILE: UserProfile = {
  goal: "general_fitness",
  level: "beginner",
  availableEquipment: ["body only", "dumbbell"],
  trainingDays: [0, 2, 4]
};

export function loadSavedProfile(): UserProfile {
  return safeRead<UserProfile>(KEYS.profile, DEFAULT_PROFILE, isProfile);
}

export function saveProfile(profile: UserProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadSavedPlan(): WeeklyPlan | null {
  return safeRead<WeeklyPlan | null>(KEYS.plan, null, isPlan);
}

export function savePlan(plan: WeeklyPlan | null): void {
  safeWrite(KEYS.plan, plan);
}

export function loadSavedFeedback(): ExerciseFeedbackMap {
  return safeRead<ExerciseFeedbackMap>(KEYS.feedback, {}, isFeedback);
}

export function saveFeedback(feedback: ExerciseFeedbackMap): void {
  safeWrite(KEYS.feedback, feedback);
}

export function loadBlindRatings(): BlindRatingRecord[] {
  return safeReadList(KEYS.ratings, isRating);
}

export function saveBlindRatings(ratings: BlindRatingRecord[]): void {
  safeWrite(KEYS.ratings, ratings);
}

/** The second half of a blind comparison, saved so a reload shows the same two plans. */
export interface SavedComparison {
  baselinePlan: WeeklyPlan;
  planAMode: WeeklyPlan["mode"];
  planBMode: WeeklyPlan["mode"];
  rated: { A: boolean; B: boolean };
}

export const loadComparison = () => safeRead<SavedComparison | null>("frg_comparison_v1", null, isComparison);
export const saveComparison = (value: SavedComparison | null) =>
  safeWrite("frg_comparison_v1", value);

export const loadTester = () => safeRead<number>("frg_tester_v1", 1, (v) => Number.isInteger(v) && (v as number) > 0);
export const saveTester = (value: number) => safeWrite("frg_tester_v1", value);

export const loadCompletions = () => safeReadList("frg_done_v1", isCompletion);
export const saveCompletions = (value: Completion[]) => safeWrite("frg_done_v1", value);
