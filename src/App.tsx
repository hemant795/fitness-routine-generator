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
  const [baselinePlan, setBaselinePlan] = useState<WeeklyPlan | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [blindAssignment, setBlindAssignment] = useState<BlindAssignment>(() => {
    const recFirst = Math.random() < 0.5;
    return {
      planAMode: recFirst ? "recommender" : "random_baseline",
      planBMode: recFirst ? "random_baseline" : "recommender",
      selectedLabel: "A"
    };
  });

  const [ratedPlans, setRatedPlans] = useState<{ A: boolean; B: boolean }>({
    A: false,
    B: false
  });

  useEffect(() => {
    loadExerciseCatalog()
      .then((data) => setCatalogData(data))
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : "Failed to load exercises.")
      );
  }, []);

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
    if (recommenderPlan && !baselinePlan) {
      const eligible = filterEligibleExercises(catalogData.exercises, recommenderPlan.profile);
      const randScored = scoreRandomBaseline(eligible, 42);
      setBaselinePlan(assembleWeeklyPlan(recommenderPlan.profile, randScored, "random_baseline"));
    } else if (!recommenderPlan) {
      generatePlans();
    }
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
    const record: BlindRatingRecord = {
      id: `rate-${Date.now()}`,
      timestamp: new Date().toISOString(),
      goal: activePlan.profile.goal,
      level: activePlan.profile.level,
      mode: activeMode,
      suitable,
      notes
    };
    setRatings((prev) => [...prev, record]);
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

  return (
    <div className="clipboard-sheet">
      <header className="sheet-header">
        <h1>Training logbook</h1>
      </header>

      <SafetyDisclaimer />

      {loadError && (
        <div className="error-line" role="alert">
          <strong>Could not load exercises:</strong> {loadError}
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
          {view === "planner" ? "Test profiles (12)" : "Back to logbook"}
        </button>
      </footer>
    </div>
  );
};
