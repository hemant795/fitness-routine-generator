import { describe, expect, it } from "vitest";
import { isSuitableForGoal } from "../filtering/goalPool";
import { normalizeCatalog } from "../data/catalogMeta";
import { filterEligibleExercises } from "../filtering/hardFilter";
import { applyDifficultyFeedback, swapExerciseInPlan } from "../planner/planActions";
import { assembleWeeklyPlan, validateWeeklyPlan } from "../planner/weeklyPlanner";
import { scoreRandomBaseline } from "../recommender/randomBaseline";
import { scoreEligibleExercises } from "../recommender/scorer";
import { doneThisWeek, weeklyStreak } from "../storage/progress";
import { ratingsToCsv } from "../storage/ratingsCsv";
import { isPlan, isProfile, isRating } from "../storage/validate";
import { buildPrescription } from "../planner/prescription";
import { runTestProfileSuite } from "../testing/testProfiles";
import type { RawExercise, UserProfile } from "../types/fitness";

function makeFixtureCatalog(): RawExercise[] {
  return [
    {
      id: "Pushups",
      name: "Pushups",
      force: "push",
      level: "beginner",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["chest"],
      secondaryMuscles: ["triceps", "shoulders"],
      instructions: ["Start in plank and press up."],
      category: "strength",
      images: []
    },
    {
      id: "Decline_Push-Up",
      name: "Decline Push-Up",
      force: "push",
      level: "intermediate",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["chest"],
      secondaryMuscles: ["triceps", "shoulders"],
      instructions: ["Place feet on bench and press."],
      category: "strength",
      images: []
    },
    {
      id: "Pullups",
      name: "Pullups",
      force: "pull",
      level: "intermediate",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["lats"],
      secondaryMuscles: ["biceps"],
      instructions: ["Hang from bar and pull chest up."],
      category: "strength",
      images: []
    },
    {
      id: "Floor_Superman",
      name: "Floor Pull Back Extension",
      force: "pull",
      level: "beginner",
      mechanic: "isolation",
      equipment: "body only",
      primaryMuscles: ["middle back"],
      secondaryMuscles: ["glutes"],
      instructions: ["Lie prone and squeeze upper back."],
      category: "strength",
      images: []
    },
    {
      id: "Towel_Row_Floor",
      name: "Prone Rear Delt Squeeze",
      force: "pull",
      level: "beginner",
      mechanic: "isolation",
      equipment: "body only",
      primaryMuscles: ["lats"],
      secondaryMuscles: ["middle back"],
      instructions: ["Retract shoulder blades."],
      category: "strength",
      images: []
    },
    {
      id: "Bodyweight_Squat",
      name: "Bodyweight Squat",
      force: "push",
      level: "beginner",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["quadriceps"],
      secondaryMuscles: ["glutes"],
      instructions: ["Squat down and stand."],
      category: "strength",
      images: []
    },
    {
      id: "Bodyweight_Lunge",
      name: "Bodyweight Lunge",
      force: "push",
      level: "intermediate",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["quadriceps"],
      secondaryMuscles: ["hamstrings", "glutes"],
      instructions: ["Step forward and lower knee."],
      category: "strength",
      images: []
    },
    {
      id: "Plank",
      name: "Plank",
      force: "static",
      level: "beginner",
      mechanic: "isolation",
      equipment: "body only",
      primaryMuscles: ["abdominals"],
      secondaryMuscles: [],
      instructions: ["Hold rigid plank position."],
      category: "strength",
      images: []
    },
    {
      id: "Expert_Plyo_Pushup",
      name: "Expert Clap Push-Up",
      force: "push",
      level: "expert",
      mechanic: "compound",
      equipment: "body only",
      primaryMuscles: ["chest"],
      secondaryMuscles: ["triceps"],
      instructions: ["Explosive push-up."],
      category: "plyometrics",
      images: []
    },
    {
      id: "Null_Equipment_Mystery",
      name: "Mystery Null Equipment Press",
      force: "push",
      level: "beginner",
      mechanic: "compound",
      equipment: null,
      primaryMuscles: ["chest"],
      secondaryMuscles: [],
      instructions: ["Unknown equipment."],
      category: "strength",
      images: []
    },
    // Kettlebell fixtures across all 4 buckets
    {
      id: "KB_Press",
      name: "Kettlebell Shoulder Press",
      force: "push",
      level: "intermediate",
      mechanic: "compound",
      equipment: "kettlebells",
      primaryMuscles: ["shoulders"],
      secondaryMuscles: ["triceps"],
      instructions: ["Press kettlebell overhead."],
      category: "strength",
      images: []
    },
    {
      id: "KB_Row",
      name: "Kettlebell Row",
      force: "pull",
      level: "beginner",
      mechanic: "compound",
      equipment: "kettlebells",
      primaryMuscles: ["lats"],
      secondaryMuscles: ["biceps"],
      instructions: ["Row kettlebell to hip."],
      category: "strength",
      images: []
    },
    {
      id: "KB_Goblet_Squat",
      name: "Kettlebell Goblet Squat",
      force: "push",
      level: "beginner",
      mechanic: "compound",
      equipment: "kettlebells",
      primaryMuscles: ["quadriceps"],
      secondaryMuscles: ["glutes"],
      instructions: ["Squat holding kettlebell."],
      category: "strength",
      images: []
    },
    {
      id: "KB_Windmill",
      name: "Kettlebell Windmill",
      force: "static",
      level: "expert",
      mechanic: "compound",
      equipment: "kettlebells",
      primaryMuscles: ["abdominals"],
      secondaryMuscles: ["shoulders"],
      instructions: ["Hinge laterally under load."],
      category: "strength",
      images: []
    },
    // Narrow equipment: e-z curl bar (biceps/triceps only -> missing legs & core)
    {
      id: "EZ_Bar_Curl",
      name: "EZ-Bar Curl",
      force: "pull",
      level: "beginner",
      mechanic: "isolation",
      equipment: "e-z curl bar",
      primaryMuscles: ["biceps"],
      secondaryMuscles: ["forearms"],
      instructions: ["Curl bar up."],
      category: "strength",
      images: []
    }
  ];
}

describe("Hard Filtering & Overrides", () => {
  it("never treats null equipment as body only and enforces overrides", () => {
    const { exercises } = normalizeCatalog(makeFixtureCatalog());
    const eligible = filterEligibleExercises(exercises, {
      availableEquipment: ["body only"],
      level: "expert"
    });

    const ids = eligible.map((e) => e.id);
    expect(ids).not.toContain("Null_Equipment_Mystery");
    expect(ids).not.toContain("Pullups"); // requires pull-up bar override
    expect(ids).not.toContain("Decline_Push-Up"); // requires bench override
    expect(ids).toContain("Pushups");

    const withBar = filterEligibleExercises(exercises, {
      availableEquipment: ["body only", "pull-up bar"],
      level: "intermediate"
    });
    expect(withBar.map((e) => e.id)).toContain("Pullups");
    expect(withBar.map((e) => e.id)).not.toContain("Expert_Plyo_Pushup");
  });
});

describe("Content-Based Recommender & Feedback", () => {
  it("scores goal matches deterministically and adjusts on too_easy / too_hard", () => {
    const { exercises, meta } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "strength",
      level: "expert",
      availableEquipment: ["body only", "bench"],
      trainingDays: [0, 2, 4]
    };

    const eligible = filterEligibleExercises(exercises, profile);
    const baseline = scoreEligibleExercises(eligible, profile, meta, {});
    expect(baseline[0].explanation).toContain("cosine");

    // Mark beginner Pushups as too_easy -> should demote Pushups and favour harder Decline_Push-Up
    const afterEasy = scoreEligibleExercises(eligible, profile, meta, {
      Pushups: "too_easy"
    });
    const pushupRankBefore = baseline.findIndex((x) => x.exercise.id === "Pushups");
    const pushupRankAfter = afterEasy.findIndex((x) => x.exercise.id === "Pushups");
    const declineRankAfter = afterEasy.findIndex((x) => x.exercise.id === "Decline_Push-Up");

    expect(pushupRankAfter).toBeGreaterThan(pushupRankBefore);
    expect(declineRankAfter).toBeLessThan(pushupRankAfter);
  });
});

describe("Weekly Planner Rules & Swaps", () => {
  it("prevents consecutive-day primary muscle overlap across Sun -> Mon wrap on 7-day plan", () => {
    const { exercises, meta } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "muscle_gain",
      level: "intermediate",
      availableEquipment: ["body only", "bench"],
      trainingDays: [0, 1, 2, 3, 4, 5, 6]
    };

    const eligible = filterEligibleExercises(exercises, profile);
    const scored = scoreEligibleExercises(eligible, profile, meta, {});
    const plan = assembleWeeklyPlan(profile, scored, "recommender");

    expect(plan.error).toBeNull();
    expect(validateWeeklyPlan(plan).valid).toBe(true);
  });

  it("reports explicit failure instead of relaxing filters for narrow equipment", () => {
    const { exercises, meta } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "muscle_gain",
      level: "beginner",
      availableEquipment: ["e-z curl bar"],
      trainingDays: [0, 2, 4]
    };

    const eligible = filterEligibleExercises(exercises, profile);
    const scored = scoreEligibleExercises(eligible, profile, meta, {});
    const plan = assembleWeeklyPlan(profile, scored, "recommender");

    expect(plan.error).toContain("Cannot build a balanced plan");
  });

  it("swaps an exercise for the same muscle and preserves all plan invariants", () => {
    const { exercises, meta } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "general_fitness",
      level: "intermediate",
      availableEquipment: ["body only", "bench"],
      trainingDays: [0, 2, 4]
    };

    const eligible = filterEligibleExercises(exercises, profile);
    const scored = scoreEligibleExercises(eligible, profile, meta, {});
    const plan = assembleWeeklyPlan(profile, scored, "recommender");
    expect(plan.error).toBeNull();

    const monday = plan.days[0];
    const chestSlot = monday.exercises.find((e) => e.exercise.primaryMuscles.includes("chest"))!;
    const swap = swapExerciseInPlan(plan, 0, chestSlot.slotId, scored);

    expect(swap.swapped).toBe(true);
    expect(validateWeeklyPlan(swap.updatedPlan).valid).toBe(true);

    const fb = applyDifficultyFeedback(
      plan,
      0,
      chestSlot.slotId,
      "too_easy",
      exercises,
      meta,
      {}
    );
    expect(fb.nextFeedback[chestSlot.exercise.id]).toBe("too_easy");
  });

  it("keeps random baseline inside hard filters and valid recovery rules", () => {
    const { exercises } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "endurance",
      level: "expert",
      availableEquipment: ["kettlebells"],
      trainingDays: [0, 2, 4]
    };

    const eligible = filterEligibleExercises(exercises, profile);
    const rand = scoreRandomBaseline(eligible, 123);
    const plan = assembleWeeklyPlan(profile, rand, "random_baseline");

    expect(plan.error).toBeNull();
    expect(validateWeeklyPlan(plan).valid).toBe(true);
  });

  it("passes fixture subset of test profiles", () => {
    const { exercises, meta } = normalizeCatalog(makeFixtureCatalog());
    const results = runTestProfileSuite(exercises, meta);
    // All fixture-supported profiles (4, 11, 12) should pass against the small fixture
    const subsetIds = new Set([
      "tp-04-expert-single-equipment-kb",
      "tp-11-impossible-narrow-ezbar",
      "tp-12-empty-days-failure"
    ]);
    for (const r of results.filter((x) => subsetIds.has(x.profileId))) {
      expect(r.passed).toBe(true);
    }
  });
});

describe("Regressions found on the full dataset", () => {
  const base = makeFixtureCatalog()[0];

  it("requires a bench when a barbell press is done on one", () => {
    const { exercises } = normalizeCatalog([
      { ...base, id: "BP", name: "Barbell Bench Press", equipment: "barbell",
        instructions: ["Lie back on a flat bench."] }
    ]);
    const owned = { availableEquipment: ["barbell"], level: "expert" as const };
    expect(filterEligibleExercises(exercises, owned)).toHaveLength(0);
  });

  it("never uses a stretch as a working set", () => {
    const { exercises } = normalizeCatalog([{ ...base, category: "stretching" }]);
    expect(isSuitableForGoal(exercises[0], "strength")).toBe(false);
  });

  it("puts at most one cardio block in a day and runs sprints as intervals", () => {
    const cardio = ["Burpees", "Hill Sprints", "Walking, Outdoor"].map((name) => ({
      ...base,
      id: name,
      name,
      category: "cardio",
      primaryMuscles: ["quadriceps"]
    }));
    const { exercises } = normalizeCatalog([...makeFixtureCatalog(), ...cardio]);
    const profile: UserProfile = {
      goal: "endurance",
      level: "expert",
      availableEquipment: ["body only"],
      trainingDays: [0, 2, 4]
    };
    const ranked = scoreRandomBaseline(filterEligibleExercises(exercises, profile), 7);
    const plan = assembleWeeklyPlan(profile, ranked, "random_baseline");

    for (const day of plan.days) {
      expect(day.exercises.filter((e) => e.exercise.category === "cardio").length).toBeLessThan(2);
    }
    const burpees = exercises.find((e) => e.name === "Burpees")!;
    expect(buildPrescription("endurance", burpees, 3).reps).toBe("30s work");
  });

  it("gives a pull day a back exercise even when arm moves rank higher", () => {
    const curl = {
      ...base, id: "Curl", name: "Curl", force: "pull", primaryMuscles: ["biceps"]
    };
    const { exercises, meta } = normalizeCatalog([...makeFixtureCatalog(), curl]);
    const profile: UserProfile = {
      goal: "general_fitness",
      level: "expert",
      availableEquipment: ["body only", "pull-up bar"],
      trainingDays: [0, 2, 4]
    };
    const ranked = scoreEligibleExercises(
      filterEligibleExercises(exercises, profile), profile, meta, {}
    ).sort((a, b) => Number(b.exercise.id === "Curl") - Number(a.exercise.id === "Curl"));
    const plan = assembleWeeklyPlan(profile, ranked, "recommender");

    expect(plan.error).toBeNull();
    for (const day of plan.days.filter((d) => !d.isRestDay)) {
      const pull = day.exercises.find((e) => e.bucket === "pull")!;
      expect(pull.exercise.primaryMuscles).not.toContain("biceps");
    }
  });
});

describe("Progress and tester results", () => {
  it("counts consecutive weeks, allowing the current week to be empty", () => {
    const done = [
      { date: "2026-12-21", day: 0 },
      { date: "2026-12-30", day: 2 }
    ];
    expect(weeklyStreak(done, new Date(2027, 0, 1))).toBe(2);
    expect(weeklyStreak(done, new Date(2027, 0, 5))).toBe(2);
    expect(weeklyStreak(done, new Date(2027, 0, 12))).toBe(0);
    expect([...doneThisWeek(done, new Date(2027, 0, 1))]).toEqual([2]);
  });

  it("escapes quotes and neutralises formulas in the CSV", () => {
    const csv = ratingsToCsv([
      {
        id: "1", timestamp: "t", goal: "strength", level: "beginner",
        mode: "recommender", suitable: true, notes: '=1+1 "x"', tester: 3
      }
    ]);
    expect(csv).toContain(`"'=1+1 ""x"""`);
  });

  it("ranks a familiar push-up above an equal unfamiliar move for beginners", () => {
    const base = makeFixtureCatalog()[0];
    const { exercises, meta } = normalizeCatalog([
      { ...base, id: "Aardvark_Press", name: "Aardvark Press" },
      base
    ]);
    const ranked = scoreEligibleExercises(
      exercises,
      { goal: "strength", level: "beginner", availableEquipment: ["body only"], trainingDays: [0] },
      meta,
      {}
    );
    expect(ranked[0].exercise.id).toBe("Pushups");
  });
});

describe("Damaged saved data", () => {
  it("rejects wrong shapes and accepts a freshly built plan", () => {
    expect(isProfile({})).toBe(false);
    expect(isProfile(null)).toBe(false);
    expect(isPlan({ days: 5 })).toBe(false);
    expect(isRating({})).toBe(false);

    const { exercises } = normalizeCatalog(makeFixtureCatalog());
    const profile: UserProfile = {
      goal: "general_fitness",
      level: "expert",
      availableEquipment: ["body only", "pull-up bar"],
      trainingDays: [0, 2, 4]
    };
    const ranked = scoreRandomBaseline(filterEligibleExercises(exercises, profile), 1);
    const plan = assembleWeeklyPlan(profile, ranked, "random_baseline");
    expect(isPlan(JSON.parse(JSON.stringify(plan)))).toBe(true);
  });
});
