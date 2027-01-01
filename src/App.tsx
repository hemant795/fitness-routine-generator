import React, { useEffect, useMemo, useState } from "react";
import { loadExerciseCatalog, type LoadedCatalog } from "./data/exerciseLoader";
import { filterEligibleExercises } from "./filtering/hardFilter";
import { applyDifficultyFeedback, swapExerciseInPlan } from "./planner/planActions";
import { assembleWeeklyPlan } from "./planner/weeklyPlanner";
import { scoreRandomBaseline } from "./recommender/randomBaseline";
import { scoreEligibleExercises } from "./recommender/scorer";
import {
  loadBlindRatings,
  loadSavedFeedback,
  loadSavedPlan,
  loadSavedProfile,
  loadComparison,
  loadCompletions,
  loadTester,
  saveComparison,
  saveCompletions,
  saveTester,
  DEFAULT_PROFILE,
  saveBlindRatings,
  saveFeedback,
  savePlan,
  saveProfile
} from "./storage/persistence";
import type {
  BlindAssignment,
  BlindRatingRecord,
  ExerciseFeedbackMap,
  FeedbackRating,
  UserProfile,
  Weekday,
  WeeklyPlan
} from "./types/fitness";
import { WEEKDAY_NAMES } from "./planner/weeklyPlanner";
import { toDateKey, type Completion } from "./storage/progress";
import { downloadCsv, ratingsToCsv } from "./storage/ratingsCsv";
import { TesterTools } from "./ui/TesterTools";
import { ProfileForm } from "./ui/ProfileForm";
import { SafetyDisclaimer } from "./ui/SafetyDisclaimer";
import { TestProfilesPage } from "./ui/TestProfilesPage";
import { WeeklyPlanView } from "./ui/WeeklyPlanView";

export const App: React.FC = () => {
  const [catalogData, setCatalogData] = useState<LoadedCatalog | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<"planner" | "tests">("planner");

  const [profile, setProfile] = useState<UserProfile>(() => loadSavedProfile());
  const [feedback, setFeedback] = useState<ExerciseFeedbackMap>(() => loadSavedFeedback());
  const [ratings, setRatings] = useState<BlindRatingRecord[]>(() => loadBlindRatings());

  const [recommenderPlan, setRecommenderPlan] = useState<WeeklyPlan | null>(() => loadSavedPlan());
  const [saved] = useState(() => loadComparison());
  const [baselinePlan, setBaselinePlan] = useState<WeeklyPlan | null>(saved?.baselinePlan ?? null);
  const [tester, setTester] = useState(() => loadTester());
  const [completions, setCompletions] = useState<Completion[]>(() => loadCompletions());
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [blindAssignment, setBlindAssignment] = useState<BlindAssignment>(() => ({
    planAMode: saved?.planAMode ?? "recommender",
    planBMode: saved?.planBMode ?? "random_baseline",
    selectedLabel: "A"
  }));

  const [ratedPlans, setRatedPlans] = useState(saved?.rated ?? { A: false, B: false });

  const loadCatalog = () => {
    setLoadError(null);
    loadExerciseCatalog()
      .then((data) => setCatalogData(data))
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : "Failed to load exercises.")
      );
  };

  useEffect(loadCatalog, []);

  useEffect(() => {
    saveTester(tester);
  }, [tester]);

  useEffect(() => {
    saveCompletions(completions);
  }, [completions]);

  useEffect(() => {
    if (!baselinePlan) return;
    const { planAMode, planBMode } = blindAssignment;
    saveComparison({ baselinePlan, planAMode, planBMode, rated: ratedPlans });
  }, [baselinePlan, blindAssignment, ratedPlans]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveFeedback(feedback);
  }, [feedback]);

  useEffect(() => {
    savePlan(recommenderPlan);
  }, [recommenderPlan]);

  useEffect(() => {
    saveBlindRatings(ratings);
  }, [ratings]);

  const generatePlans = (nextProfile: UserProfile = profile, nextFeedback = feedback) => {
    if (!catalogData) return;
    const eligible = filterEligibleExercises(catalogData.exercises, nextProfile);

    const recScored = scoreEligibleExercises(
      eligible,
      nextProfile,
      catalogData.meta,
      nextFeedback
    );
    const recPlan = assembleWeeklyPlan(nextProfile, recScored, "recommender");

    const randScored = scoreRandomBaseline(eligible, Date.now());
    const randPlan = assembleWeeklyPlan(nextProfile, randScored, "random_baseline");

    const recFirst = Math.random() < 0.5;
    setBlindAssignment({
      planAMode: recFirst ? "recommender" : "random_baseline",
      planBMode: recFirst ? "random_baseline" : "recommender",
      selectedLabel: "A"
    });
    setRatedPlans({ A: false, B: false });
    setRecommenderPlan(recPlan);
    setBaselinePlan(randPlan);
    setActionMessage(null);
  };

  useEffect(() => {
    if (!catalogData) return;
    // A saved comparison is reused as it is; anything incomplete starts afresh.
    if (!recommenderPlan || !baselinePlan) generatePlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogData]);

  const planA =
    blindAssignment.planAMode === "recommender" ? recommenderPlan : baselinePlan;
  const planB =
    blindAssignment.planBMode === "recommender" ? recommenderPlan : baselinePlan;

  const activeMode =
    blindAssignment.selectedLabel === "A"
      ? blindAssignment.planAMode
      : blindAssignment.planBMode;
  const activePlan = blindAssignment.selectedLabel === "A" ? planA : planB;

  const activeScoredCandidates = useMemo(() => {
    if (!catalogData || !activePlan) return [];
    const eligible = filterEligibleExercises(catalogData.exercises, activePlan.profile);
    return activeMode === "recommender"
      ? scoreEligibleExercises(eligible, activePlan.profile, catalogData.meta, feedback)
      : scoreRandomBaseline(eligible, 1337);
  }, [catalogData, activePlan, activeMode, feedback]);

  const setActivePlan = (updated: WeeklyPlan) => {
    if (activeMode === "recommender") {
      setRecommenderPlan(updated);
    } else {
      setBaselinePlan(updated);
    }
  };

  const handleSwap = (day: Weekday, slotId: string) => {
    if (!activePlan) return;
    const res = swapExerciseInPlan(activePlan, day, slotId, activeScoredCandidates);
    if (res.swapped) {
      setActivePlan(res.updatedPlan);
    }
    setActionMessage(res.message);
  };

  const handleFeedback = (day: Weekday, slotId: string, rating: FeedbackRating) => {
    if (!activePlan || !catalogData) return;
    const { nextFeedback, swapResult } = applyDifficultyFeedback(
      activePlan,
      day,
      slotId,
      rating,
      catalogData.exercises,
      catalogData.meta,
      feedback,
      activeMode === "random_baseline" ? activeScoredCandidates : undefined
    );
    setFeedback(nextFeedback);
    if (swapResult.swapped) {
      setActivePlan(swapResult.updatedPlan);
    }
    setActionMessage(
      `Saved "${rating === "too_easy" ? "Too easy" : "Too hard"}" feedback. ${swapResult.message}`
    );
  };

  const handleBlindRating = (suitable: boolean, notes: string) => {
    if (!activePlan) return;
    const { profile: rated, days } = activePlan;
    const record: BlindRatingRecord = {
      id: `rate-${Date.now()}`,
      timestamp: new Date().toISOString(),
      goal: rated.goal,
      level: rated.level,
      mode: activeMode,
      suitable,
      notes,
      tester,
      planId: activePlan.id,
      planLabel: blindAssignment.selectedLabel,
      trainingDays: rated.trainingDays.map((d) => WEEKDAY_NAMES[d]).join(" "),
      equipment: rated.availableEquipment.join("; "),
      exercises: days
        .filter((d) => !d.isRestDay)
        .map((d) => `${d.dayName}: ${d.exercises.map((e) => e.exercise.name).join(", ")}`)
        .join(" | ")
    };
    // Rating the same plan again replaces the earlier answer.
    setRatings((prev) => [
      ...prev.filter((r) => r.tester !== tester || r.planId !== activePlan.id),
      record
    ]);
    setRatedPlans((prev) => ({
      ...prev,
      [blindAssignment.selectedLabel]: true
    }));
    setActionMessage(
      `Saved rating (${suitable ? "Suitable" : "Not suitable"}) for Plan ${
        blindAssignment.selectedLabel
      }.`
    );
  };

  const startNewTester = () => {
    setTester((n) => n + 1);
    setProfile(DEFAULT_PROFILE);
    setFeedback({});
    setCompletions([]);
    generatePlans(DEFAULT_PROFILE, {});
  };

  const finishDay = (day: Weekday) => {
    const date = toDateKey(new Date());
    setCompletions((prev) =>
      prev.some((c) => c.date === date && c.day === day) ? prev : [...prev, { date, day }]
    );
  };

  return (
    <div className="clipboard-sheet">
      <header className="sheet-header">
        <h1>Fitness planner</h1>
      </header>

      <SafetyDisclaimer />

      {loadError && (
        <div className="error-line" role="alert">
          <strong>Could not load exercises:</strong> {loadError}{" "}
          <button type="button" className="pill" onClick={loadCatalog}>
            Retry
          </button>
        </div>
      )}

      {!catalogData && !loadError && (
        <div className="status-line">Loading exercises...</div>
      )}

      {catalogData && view === "planner" && (
        <main>
          <ProfileForm
            profile={profile}
            meta={catalogData.meta}
            onChange={setProfile}
            onGenerate={() => generatePlans(profile, feedback)}
          />
          <WeeklyPlanView
            planA={planA}
            planB={planB}
            blindAssignment={blindAssignment}
            ratedPlans={ratedPlans}
            feedback={feedback}
            ratings={ratings}
            onSelectBlindLabel={(selectedLabel) =>
              setBlindAssignment((prev) => ({ ...prev, selectedLabel }))
            }
            onSwap={handleSwap}
            onFeedback={handleFeedback}
            onSubmitBlindRating={handleBlindRating}
            actionMessage={actionMessage}
            completions={completions}
            onFinishDay={finishDay}
          />
          <TesterTools
            tester={tester}
            ratingCount={ratings.length}
            onNewTester={startNewTester}
            onDownload={() => downloadCsv("plan-ratings.csv", ratingsToCsv(ratings))}
            onClearRatings={() => {
              setRatings([]);
              setTester(1);
            }}
          />
        </main>
      )}

      {catalogData && view === "tests" && (
        <main>
          <TestProfilesPage
            catalog={catalogData.exercises}
            meta={catalogData.meta}
            onBack={() => setView("planner")}
          />
        </main>
      )}

      <footer className="sheet-footer">
        <button
          type="button"
          className="footer-link"
          onClick={() => setView(view === "planner" ? "tests" : "planner")}
        >
          {view === "planner" ? "Test profiles (12)" : "Back to plan"}
        </button>
      </footer>
    </div>
  );
};
