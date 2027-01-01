import type {
  BlindRatingRecord,
  ExerciseFeedbackMap,
  UserProfile,
  WeeklyPlan
} from "../types/fitness";
import type { Completion } from "./progress";

/**
 * Saved data can be edited by hand, cut short, or left over from an older version.
 * These checks cover every field the screens read, so bad data is dropped, not rendered.
 */
type Dict = Record<string, unknown>;

const GOALS = ["strength", "muscle_gain", "general_fitness", "endurance"];
const LEVELS = ["beginner", "intermediate", "expert"];
const MODES = ["recommender", "random_baseline"];

export const isObject = (v: unknown): v is Dict =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isText = (v: unknown): v is string => typeof v === "string";
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);
const isWeekday = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6;

export const isProfile = (v: unknown): v is UserProfile =>
  isObject(v) &&
  GOALS.includes(v.goal as string) &&
  LEVELS.includes(v.level as string) &&
  isTextList(v.availableEquipment) &&
  Array.isArray(v.trainingDays) &&
  v.trainingDays.every(isWeekday);

const isPlannedExercise = (v: unknown) =>
  isObject(v) &&
  isText(v.slotId) &&
  isText(v.bucket) &&
  isText(v.explanation) &&
  isObject(v.prescription) &&
  typeof v.prescription.sets === "number" &&
  isText(v.prescription.reps) &&
  isObject(v.exercise) &&
  isText(v.exercise.id) &&
  isText(v.exercise.name) &&
  isText(v.exercise.level) &&
  isText(v.exercise.category) &&
  isTextList(v.exercise.primaryMuscles) &&
  isTextList(v.exercise.requiredEquipment) &&
  isTextList(v.exercise.instructions) &&
  isTextList(v.exercise.images);

const isPlanDay = (v: unknown) =>
  isObject(v) &&
  isWeekday(v.day) &&
  isText(v.dayName) &&
  isText(v.splitLabel) &&
  typeof v.isRestDay === "boolean" &&
  Array.isArray(v.exercises) &&
  v.exercises.every(isPlannedExercise);

export const isPlan = (v: unknown): v is WeeklyPlan =>
  isObject(v) &&
  isText(v.id) &&
  isText(v.splitSummary) &&
  MODES.includes(v.mode as string) &&
  isProfile(v.profile) &&
  isTextList(v.warnings) &&
  Array.isArray(v.days) &&
  v.days.every(isPlanDay) &&
  (v.error !== null ? isText(v.error) : v.days.length === 7);

export const isComparison = (v: unknown) =>
  isObject(v) &&
  isPlan(v.baselinePlan) &&
  MODES.includes(v.planAMode as string) &&
  MODES.includes(v.planBMode as string) &&
  isObject(v.rated) &&
  typeof v.rated.A === "boolean" &&
  typeof v.rated.B === "boolean";

export const isRating = (v: unknown): v is BlindRatingRecord =>
  isObject(v) && MODES.includes(v.mode as string) && typeof v.suitable === "boolean";

export const isCompletion = (v: unknown): v is Completion =>
  isObject(v) && isText(v.date) && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && isWeekday(v.day);

export const isFeedback = (v: unknown): v is ExerciseFeedbackMap =>
  isObject(v) && Object.values(v).every((x) => x === "too_easy" || x === "too_hard");
