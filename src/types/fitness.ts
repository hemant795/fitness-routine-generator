export type Goal = "strength" | "muscle_gain" | "general_fitness" | "endurance";

export type Level = "beginner" | "intermediate" | "expert";

/** 0 = Monday ... 6 = Sunday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type MovementBucket = "push" | "pull" | "legs" | "core";

export interface RawExercise {
  id: string;
  name: string;
  force: string | null;
  level: string;
  mechanic: string | null;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
}

export interface NormalizedExercise extends RawExercise {
  /** Base equipment plus any extra equipment required from overrides */
  requiredEquipment: string[];
  /** Extra equipment tags added by equipmentOverrides.ts */
  overrideTags: string[];
  bucket: MovementBucket;
}

export interface CatalogMeta {
  equipmentOptions: string[];
  overrideEquipmentOptions: string[];
  levels: Level[];
  categories: string[];
  forces: string[];
  mechanics: string[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
}

export interface UserProfile {
  goal: Goal;
  level: Level;
  availableEquipment: string[];
  trainingDays: Weekday[];
}

export type FeedbackRating = "too_easy" | "too_hard";

export type ExerciseFeedbackMap = Record<string, FeedbackRating>;

export interface ScoreReason {
  feature: string;
  label: string;
  contribution: number;
}

export interface ScoredExercise {
  exercise: NormalizedExercise;
  baseSimilarity: number;
  feedbackAdjustment: number;
  finalScore: number;
  reasons: ScoreReason[];
  explanation: string;
}

export interface Prescription {
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface PlannedExercise {
  slotId: string;
  bucket: MovementBucket;
  exercise: NormalizedExercise;
  prescription: Prescription;
  score: number;
  explanation: string;
  isBaselineRandom: boolean;
  /** Exercises already shown in this slot, so Swap never cycles back */
  seenIds?: string[];
}

export interface PlanDay {
  day: Weekday;
  dayName: string;
  isRestDay: boolean;
  splitLabel: string;
  buckets: MovementBucket[];
  exercises: PlannedExercise[];
  primaryMusclesWorked: string[];
}

export interface WeeklyPlan {
  id: string;
  createdAt: string;
  profile: UserProfile;
  mode: "recommender" | "random_baseline";
  splitSummary: string;
  volumeNote: string | null;
  days: PlanDay[];
  warnings: string[];
  error: string | null;
}

export interface BlindAssignment {
  planAMode: "recommender" | "random_baseline";
  planBMode: "recommender" | "random_baseline";
  selectedLabel: "A" | "B";
}

export interface BlindRatingRecord {
  id: string;
  timestamp: string;
  goal: Goal;
  level: Level;
  mode: "recommender" | "random_baseline";
  suitable: boolean;
  notes: string;
  /** Absent on ratings saved by earlier versions. */
  tester?: number;
  planId?: string;
  planLabel?: "A" | "B";
  trainingDays?: string;
  equipment?: string;
  exercises?: string;
}

export interface TestProfile {
  id: string;
  name: string;
  description: string;
  profile: UserProfile;
  expectSuccess: boolean;
  expectedErrorSubstring?: string;
}

export interface TestRunResult {
  profileId: string;
  name: string;
  description: string;
  passed: boolean;
  durationMs: number;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  error: string | null;
}
