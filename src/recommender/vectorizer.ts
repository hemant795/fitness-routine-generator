import type { CatalogMeta, Goal, Level, NormalizedExercise } from "../types/fitness";

export type SparseVector = Record<string, number>;

export interface VectorContribution {
  feature: string;
  label: string;
  contribution: number;
}

const FEATURE_LABELS: Record<string, string> = {
  pm: "primary muscle",
  sm: "secondary muscle",
  mech: "movement mechanic",
  force: "force pattern",
  cat: "training category",
  eq: "equipment fit",
  lvl: "difficulty level"
};

export function formatFeatureLabel(featureKey: string): string {
  const idx = featureKey.indexOf(":");
  if (idx === -1) return featureKey;
  const prefix = featureKey.slice(0, idx);
  const value = featureKey.slice(idx + 1);
  const groupLabel = FEATURE_LABELS[prefix] ?? prefix;
  return `${groupLabel} (${value})`;
}

export function encodeExerciseVector(exercise: NormalizedExercise): SparseVector {
  const vec: SparseVector = {};

  for (const pm of exercise.primaryMuscles) {
    vec[`pm:${pm}`] = 1.0;
  }
  for (const sm of exercise.secondaryMuscles) {
    vec[`sm:${sm}`] = 0.45;
  }
  if (exercise.mechanic) {
    vec[`mech:${exercise.mechanic}`] = 1.0;
  }
  if (exercise.force) {
    vec[`force:${exercise.force}`] = 0.75;
  }
  if (exercise.category) {
    vec[`cat:${exercise.category}`] = 1.25;
  }
  for (const eq of exercise.requiredEquipment) {
    vec[`eq:${eq}`] = 0.6;
  }
  if (exercise.level) {
    vec[`lvl:${exercise.level}`] = 0.7;
  }

  return vec;
}

export function buildGoalPreferenceVector(
  goal: Goal,
  level: Level,
  availableEquipment: string[],
  meta: CatalogMeta
): SparseVector {
  const pref: SparseVector = {};

  // Target user level preference
  pref[`lvl:${level}`] = 0.8;
  if (level === "expert") pref["lvl:intermediate"] = 0.4;
  if (level === "intermediate") pref["lvl:beginner"] = 0.3;

  // User equipment preference (mild affinity, never overrides hard filter)
  for (const eq of availableEquipment) {
    pref[`eq:${eq}`] = 0.35;
  }

  const addIfKnown = (prefix: string, value: string, weight: number, allowed: string[]) => {
    if (allowed.length === 0 || allowed.includes(value)) {
      pref[`${prefix}:${value}`] = weight;
    }
  };

  // Balanced primary muscle baseline across catalog muscles
  for (const m of meta.primaryMuscles) {
    pref[`pm:${m}`] = 0.65;
  }
  for (const m of meta.secondaryMuscles) {
    pref[`sm:${m}`] = 0.3;
  }

  switch (goal) {
    case "strength":
      addIfKnown("cat", "strength", 1.5, meta.categories);
      addIfKnown("cat", "powerlifting", 1.35, meta.categories);
      addIfKnown("cat", "olympic weightlifting", 1.0, meta.categories);
      addIfKnown("mech", "compound", 1.6, meta.mechanics);
      addIfKnown("mech", "isolation", 0.25, meta.mechanics);
      addIfKnown("force", "push", 0.7, meta.forces);
      addIfKnown("force", "pull", 0.7, meta.forces);
      for (const m of ["quadriceps", "hamstrings", "glutes", "chest", "lats", "middle back", "shoulders", "lower back"]) {
        addIfKnown("pm", m, 0.9, meta.primaryMuscles);
      }
      break;

    case "muscle_gain":
      addIfKnown("cat", "strength", 1.6, meta.categories);
      addIfKnown("mech", "compound", 1.15, meta.mechanics);
      addIfKnown("mech", "isolation", 0.95, meta.mechanics);
      addIfKnown("force", "push", 0.7, meta.forces);
      addIfKnown("force", "pull", 0.7, meta.forces);
      for (const m of meta.primaryMuscles) {
        pref[`pm:${m}`] = 0.85;
      }
      for (const m of meta.secondaryMuscles) {
        pref[`sm:${m}`] = 0.55;
      }
      break;

    case "general_fitness":
      addIfKnown("cat", "strength", 1.1, meta.categories);
      addIfKnown("cat", "cardio", 0.8, meta.categories);
      addIfKnown("cat", "plyometrics", 0.55, meta.categories);
      addIfKnown("cat", "stretching", 0.4, meta.categories);
      addIfKnown("mech", "compound", 1.1, meta.mechanics);
      addIfKnown("mech", "isolation", 0.45, meta.mechanics);
      addIfKnown("force", "push", 0.65, meta.forces);
      addIfKnown("force", "pull", 0.65, meta.forces);
      addIfKnown("force", "static", 0.45, meta.forces);
      break;

    case "endurance":
      addIfKnown("cat", "cardio", 1.55, meta.categories);
      addIfKnown("cat", "plyometrics", 1.2, meta.categories);
      addIfKnown("cat", "strength", 0.85, meta.categories);
      addIfKnown("mech", "compound", 1.05, meta.mechanics);
      addIfKnown("mech", "isolation", 0.35, meta.mechanics);
      addIfKnown("force", "push", 0.55, meta.forces);
      addIfKnown("force", "pull", 0.55, meta.forces);
      addIfKnown("force", "static", 0.6, meta.forces);
      for (const m of ["quadriceps", "hamstrings", "glutes", "abdominals", "calves", "shoulders"]) {
        addIfKnown("pm", m, 0.85, meta.primaryMuscles);
      }
      break;
  }

  return pref;
}

export function vectorNorm(vec: SparseVector): number {
  let sumSq = 0;
  for (const val of Object.values(vec)) {
    sumSq += val * val;
  }
  return Math.sqrt(sumSq);
}

export function cosineSimilarityWithReasons(
  exerciseVec: SparseVector,
  preferenceVec: SparseVector
): { similarity: number; contributions: VectorContribution[] } {
  const normA = vectorNorm(exerciseVec);
  const normB = vectorNorm(preferenceVec);
  if (normA === 0 || normB === 0) {
    return { similarity: 0, contributions: [] };
  }

  const denom = normA * normB;
  let dot = 0;
  const contributions: VectorContribution[] = [];

  for (const [feature, weightA] of Object.entries(exerciseVec)) {
    const weightB = preferenceVec[feature];
    if (weightB !== undefined && weightB !== 0) {
      const contrib = (weightA * weightB) / denom;
      dot += weightA * weightB;
      contributions.push({
        feature,
        label: formatFeatureLabel(feature),
        contribution: contrib
      });
    }
  }

  contributions.sort((a, b) => b.contribution - a.contribution);

  return {
    similarity: dot / denom,
    contributions
  };
}
