# Fitness Routine Generator (v1)

Client-side React + TypeScript weekly workout planner powered by the public-domain `free-exercise-db` catalog, deterministic cosine-similarity ranking, and strict recovery-aware scheduling rules.

## Setup & Commands

1. Install Node.js 20+.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```
4. Run unit tests:
   ```bash
   npm test
   ```
5. Build static production bundle (`dist/`):
   ```bash
   npm run build
   ```

Deploy `dist/` to any static host (GitHub Pages, Netlify, Cloudflare Pages, Vercel static).

## Architecture

- `src/data/` — Fetches `exercises.json` from `free-exercise-db`, extracts allowed catalog enums dynamically, and applies `equipmentOverrides.ts` to `"body only"` movements requiring a bar, bench, box, or wall.
- `src/filtering/` — Hard filters for equipment (with overrides) and level (`selected level and below`). Null equipment is strictly excluded.
- `src/recommender/` — Sparse feature vectorization (`primaryMuscles`, `secondaryMuscles`, `mechanic`, `force`, `category`, `equipment`, `level`), goal preference vectors, cosine similarity scoring, feedback re-weighting (`too_easy` / `too_hard`), template explanations, and blind random baseline.
- `src/planner/` — Pure functions mapping muscles to `push`/`pull`/`legs`/`core`, setting goal-based sets/reps/rest, adapting splits to chosen weekdays, enforcing zero consecutive-day hard primary-muscle overlap (including Sunday → Monday), and validating swaps.
- `src/storage/` — `localStorage` persistence for user profile, active plan, feedback, and blind tester ratings.
- `src/testing/` & `src/tests/` — 12 edge-case test profiles, in-app pass/fail dashboard, and Vitest unit tests.

## Design Decisions

1. **Dynamic enums from dataset**: Allowed equipment, categories, muscles, force, and mechanic values are derived from `exercises.json` at runtime rather than guessed.
2. **Strict `null` equipment policy**: Exercises with `equipment: null` are never treated as `"body only"` and are excluded from equipment-filtered plans.
3. **Editable `"body only"` override file**: `src/data/equipmentOverrides.ts` supports both exact `id` overrides and regex keyword rules (e.g., pull-ups requiring `"pull-up bar"`, dips requiring `"dip bar"`, incline/decline push-ups requiring `"bench"`). These extra tags appear in the equipment picker so users with pure floor space are not given bar/bench exercises.
4. **7-day cyclic recovery check**: Weekdays wrap around `Sun (6) -> Mon (0)`. Splits adapt automatically (`Full-Body` when non-consecutive, `Upper / Lower+Core` for 2 consecutive days, disjoint `Push / Pull / Legs / Core` cycle for 3–7 days), and every placement/swap checks actual `primaryMuscles` against both adjacent days.
5. **No filter relaxation on failure**: If filters yield too few exercises to satisfy balance + consecutive-day recovery, an explicit message explains which bucket/rule failed.
6. **Blind A/B testing**: Plan A vs Plan B randomly maps to Recommender vs Random Baseline (both inside the same hard filters) so testers can rate suitability unbiasedly.

## Assumptions & Known Limitations

- **Network dependency on first load**: Fetches `exercises.json` and exercise images from GitHub Raw (`yuhonas/free-exercise-db`)[[3](https://www.google.com/url?sa=E&q=https%3A%2F%2Fvertexaisearch.cloud.google.com%2Fgrounding-api-redirect%2FAUZIYQEt2hleoezsV97Y0g4O6xuikJWFWZhJ-gBsgJq5_7qAbalSmwcqaqvp6l5JVKpwiTvya-Acc4isl_Ab5gIoHH_HM0UKNIP5P_td9VuL-9KAseN0R6t9rgV6WR3S7VQ3Kc2g)]. If GitHub Raw is offline or rate-limited[[3](https://www.google.com/url?sa=E&q=https%3A%2F%2Fvertexaisearch.cloud.google.com%2Fgrounding-api-redirect%2FAUZIYQEt2hleoezsV97Y0g4O6xuikJWFWZhJ-gBsgJq5_7qAbalSmwcqaqvp6l5JVKpwiTvya-Acc4isl_Ab5gIoHH_HM0UKNIP5P_td9VuL-9KAseN0R6t9rgV6WR3S7VQ3Kc2g)], users must retry or host a local copy of `exercises.json`.
- **Single-piece narrow equipment**: Equipment such as `"e-z curl bar"` or `"foam roll"` alone does not cover all four movement buckets (`push`, `pull`, `legs`, `core`). The app intentionally reports an unsatisfied-rule error rather than relaxing filters.
- **Secondary muscle overlap**: The consecutive-day hard rule enforces disjoint `primaryMuscles` across adjacent days (matching the specification); secondary muscles (e.g., triceps during chest press followed by triceps on a later day) are tolerated via split ordering (`Push -> Pull -> Legs -> Core`).
- **Out of scope**: Posture checking, wearables, nutrition/calories, injury rehab, medical advice, authentication, and backend storage.

## Changes after review

- Extra equipment is inferred from names and instructions for every equipment type. It is a keyword heuristic, so member 1 should hand-check the tags.
- Stretches and neck exercises are never prescribed as working sets; cardio is prescribed in minutes.
- Swap stays on the same primary muscle and never repeats an exercise already shown in that slot. "Too hard" never picks a higher level and "Too easy" never a lower one (the level may stay the same).
- Explanations stay hidden until both blind plans are rated.
- Bodyweight only, with no bar, cannot produce a balanced week: the dataset has no such pulling strength exercise. Test profile 1 now expects the clear error message.
- Reloading the page starts a new blind comparison, so testers should rate both plans without reloading.
