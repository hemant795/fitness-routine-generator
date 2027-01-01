import { getLevelRank } from "../data/catalogMeta";
import type {
  CatalogMeta,
  ExerciseFeedbackMap,
  Goal,
  NormalizedExercise,
  ScoredExercise,
  UserProfile
} from "../types/fitness";
import {
  buildGoalPreferenceVector,
  cosineSimilarityWithReasons,
  encodeExerciseVector,
  type SparseVector
} from "./vectorizer";
import { stapleBonus } from "./staples";

const GOAL_LABELS: Record<Goal, string> = {
  strength: "strength",
  muscle_gain: "muscle gain",
  general_fitness: "general fitness",
  endurance: "endurance"
};

export function buildExplanationFromReasons(
  goal: Goal,
  scored: Omit<ScoredExercise, "explanation">,
  feedbackNote: string | null
): string {
  const top = scored.reasons.slice(0, 3);
  const reasonText =
    top.length > 0
      ? top.map((r) => `${r.label} (+${(r.contribution * 100).toFixed(1)}%)`).join(", ")
      : "eligible equipment and difficulty match";

  const base = `Selected for ${GOAL_LABELS[goal]} (cosine ${(scored.baseSimilarity * 100).toFixed(0)}%): ${reasonText}.`;
  return feedbackNote ? `${base} ${feedbackNote}` : base;
}

export function scoreEligibleExercises(
  eligible: NormalizedExercise[],
  profile: UserProfile,
  meta: CatalogMeta,
  feedback: ExerciseFeedbackMap
): ScoredExercise[] {
  const prefVec = buildGoalPreferenceVector(
    profile.goal,
    profile.level,
    profile.availableEquipment,
    meta
  );

  const vecById = new Map<string, SparseVector>();
  const exById = new Map<string, NormalizedExercise>();
  for (const ex of eligible) {
    vecById.set(ex.id, encodeExerciseVector(ex));
    exById.set(ex.id, ex);
  }

  const feedbackEntries = Object.entries(feedback).filter(([id]) => exById.has(id));

  const results: ScoredExercise[] = eligible.map((ex) => {
    const exVec = vecById.get(ex.id)!;
    const { similarity, contributions } = cosineSimilarityWithReasons(exVec, prefVec);

    let feedbackAdjustment = 0;
    const notes: string[] = [];
    const exRank = getLevelRank(ex.level);

    // Direct penalty on exercises marked too easy or too hard
    const directRating = feedback[ex.id];
    if (directRating === "too_hard") {
      feedbackAdjustment -= 0.55;
      notes.push("Demoted because you marked it too hard.");
    } else if (directRating === "too_easy") {
      feedbackAdjustment -= 0.55;
      notes.push("Demoted because you marked it too easy.");
    }

    // Favour easier or harder similar exercises inside the hard filters
    for (const [ratedId, rating] of feedbackEntries) {
      if (ratedId === ex.id) continue;
      const ratedEx = exById.get(ratedId)!;
      const ratedVec = vecById.get(ratedId)!;
      const { similarity: simToRated } = cosineSimilarityWithReasons(exVec, ratedVec);
      if (simToRated < 0.25) continue;

      const ratedRank = getLevelRank(ratedEx.level);
      if (rating === "too_hard") {
        if (exRank < ratedRank) {
          feedbackAdjustment += 0.28 * simToRated;
          notes.push(`Boosted as an easier alternative to ${ratedEx.name}.`);
        } else if (
          exRank === ratedRank &&
          ratedEx.mechanic === "compound" &&
          ex.mechanic === "isolation"
        ) {
          feedbackAdjustment += 0.16 * simToRated;
          notes.push(`Boosted as a lower-demand isolation alternative to ${ratedEx.name}.`);
        } else if (exRank > ratedRank) {
          feedbackAdjustment -= 0.2 * simToRated;
        }
      } else if (rating === "too_easy") {
        if (exRank > ratedRank) {
          feedbackAdjustment += 0.28 * simToRated;
          notes.push(`Boosted as a harder progression from ${ratedEx.name}.`);
        } else if (
          exRank === ratedRank &&
          ratedEx.mechanic === "isolation" &&
          ex.mechanic === "compound"
        ) {
          feedbackAdjustment += 0.16 * simToRated;
          notes.push(`Boosted as a higher-demand compound progression from ${ratedEx.name}.`);
        } else if (exRank < ratedRank) {
          feedbackAdjustment -= 0.2 * simToRated;
        }
      }
    }

    const familiarity = stapleBonus(ex, profile.level);
    if (familiarity > 0) notes.unshift("A familiar, widely taught movement.");
    const finalScore = similarity + familiarity + feedbackAdjustment;
    const partial = {
      exercise: ex,
      baseSimilarity: similarity,
      feedbackAdjustment,
      finalScore,
      reasons: contributions
    };

    const uniqueNote = notes.length > 0 ? Array.from(new Set(notes)).slice(0, 2).join(" ") : null;

    return {
      ...partial,
      explanation: buildExplanationFromReasons(profile.goal, partial, uniqueNote)
    };
  });

  // Deterministic tie-breaking by finalScore desc, then name asc
  results.sort((a, b) => {
    const diff = b.finalScore - a.finalScore;
    if (Math.abs(diff) > 1e-9) return diff;
    return a.exercise.name.localeCompare(b.exercise.name);
  });

  return results;
}
