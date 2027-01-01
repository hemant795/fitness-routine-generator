import type {
  BlindRatingRecord,
  ExerciseFeedbackMap,
  UserProfile,
  WeeklyPlan
} from "../types/fitness";
import type { Completion } from "./progress";

const KEYS = {
  profile: "frg_profile_v1",
  plan: "frg_plan_v2",
  feedback: "frg_feedback_v1",
  ratings: "frg_blind_ratings_v1"
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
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
  return safeRead<UserProfile>(KEYS.profile, DEFAULT_PROFILE);
}

export function saveProfile(profile: UserProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadSavedPlan(): WeeklyPlan | null {
  return safeRead<WeeklyPlan | null>(KEYS.plan, null);
}

export function savePlan(plan: WeeklyPlan | null): void {
  safeWrite(KEYS.plan, plan);
}

export function loadSavedFeedback(): ExerciseFeedbackMap {
  return safeRead<ExerciseFeedbackMap>(KEYS.feedback, {});
}

export function saveFeedback(feedback: ExerciseFeedbackMap): void {
  safeWrite(KEYS.feedback, feedback);
}

export function loadBlindRatings(): BlindRatingRecord[] {
  return safeRead<BlindRatingRecord[]>(KEYS.ratings, []);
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

export const loadComparison = () => safeRead<SavedComparison | null>("frg_comparison_v1", null);
export const saveComparison = (value: SavedComparison | null) =>
  safeWrite("frg_comparison_v1", value);

export const loadTester = () => safeRead<number>("frg_tester_v1", 1);
export const saveTester = (value: number) => safeWrite("frg_tester_v1", value);

export const loadCompletions = () => safeRead<Completion[]>("frg_done_v1", []);
export const saveCompletions = (value: Completion[]) => safeWrite("frg_done_v1", value);
