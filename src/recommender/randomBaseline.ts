import type { NormalizedExercise, ScoredExercise } from "../types/fitness";

/** Deterministic PRNG (Mulberry32) so tests and blind comparisons are reproducible */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scoreRandomBaseline(
  eligible: NormalizedExercise[],
  seed: number
): ScoredExercise[] {
  const rng = createSeededRng(seed);
  const scored: ScoredExercise[] = eligible.map((exercise) => {
    const score = rng();
    return {
      exercise,
      baseSimilarity: score,
      feedbackAdjustment: 0,
      finalScore: score,
      reasons: [],
      explanation: "Selected within your equipment and difficulty filters for comparison."
    };
  });

  scored.sort((a, b) => b.finalScore - a.finalScore);
  return scored;
}
