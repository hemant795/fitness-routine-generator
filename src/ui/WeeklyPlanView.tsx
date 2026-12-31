import React, { useEffect, useState } from "react";
import type {
  BlindAssignment,
  BlindRatingRecord,
  ExerciseFeedbackMap,
  FeedbackRating,
  Weekday,
  WeeklyPlan
} from "../types/fitness";
import { ExerciseCard } from "./ExerciseCard";

interface WeeklyPlanViewProps {
  planA: WeeklyPlan | null;
  planB: WeeklyPlan | null;
  blindAssignment: BlindAssignment;
  ratedPlans: { A: boolean; B: boolean };
  feedback: ExerciseFeedbackMap;
  ratings: BlindRatingRecord[];
  onSelectBlindLabel: (label: "A" | "B") => void;
  onSwap: (day: Weekday, slotId: string) => void;
  onFeedback: (day: Weekday, slotId: string, rating: FeedbackRating) => void;
  onSubmitBlindRating: (suitable: boolean, notes: string) => void;
  actionMessage: string | null;
}

function formatModeLabel(mode: "recommender" | "random_baseline"): string {
  return mode === "recommender" ? "Goal-matched plan" : "Random eligible plan";
}

function shortSplitName(splitLabel: string, isRestDay: boolean): string {
  if (isRestDay) return "Rest";
  const clean = splitLabel.replace(/\s*\(.*?\)\s*/g, "").trim();
  return clean;
}

export const WeeklyPlanView: React.FC<WeeklyPlanViewProps> = ({
  planA,
  planB,
  blindAssignment,
  ratedPlans,
  feedback,
  ratings,
  onSelectBlindLabel,
  onSwap,
  onFeedback,
  onSubmitBlindRating,
  actionMessage
}) => {
  const [notes, setNotes] = useState("");
  const activePlan = blindAssignment.selectedLabel === "A" ? planA : planB;
  const bothRated = ratedPlans.A && ratedPlans.B;

  const [selectedDayNum, setSelectedDayNum] = useState<Weekday>(0);

  // Open on the first training day whenever a new plan is shown; rest days stay clickable.
  useEffect(() => {
    const firstTraining = activePlan?.days.find((d) => !d.isRestDay);
    if (firstTraining) setSelectedDayNum(firstTraining.day);
  }, [activePlan?.id]);

  if (!activePlan) {
    return (
      <section className="sheet-section">
        <p className="muted-text">Choose your setup and press Generate plan.</p>
      </section>
    );
  }

  const recommenderYes = ratings.filter((r) => r.mode === "recommender" && r.suitable).length;
  const recommenderTotal = ratings.filter((r) => r.mode === "recommender").length;
  const randomYes = ratings.filter((r) => r.mode === "random_baseline" && r.suitable).length;
  const randomTotal = ratings.filter((r) => r.mode === "random_baseline").length;

  const selectedDay =
    activePlan.days.find((d) => d.day === selectedDayNum) ?? activePlan.days[0];

  const currentPlanRated =
    blindAssignment.selectedLabel === "A" ? ratedPlans.A : ratedPlans.B;

  return (
    <section className="sheet-section" aria-labelledby="programme-heading">
      <div className="section-head">
        <h2 id="programme-heading">Weekly programme sheet</h2>
      </div>

      <div className="blind-panel">
        <div className="blind-top">
          <div className="blind-tabs" role="group" aria-label="Blind plan switcher">
            <button
              type="button"
              aria-pressed={blindAssignment.selectedLabel === "A"}
              className={`toggle-cell ${
                blindAssignment.selectedLabel === "A" ? "toggle-cell-ink" : ""
              }`}
              onClick={() => onSelectBlindLabel("A")}
            >
              Plan A{ratedPlans.A ? " (rated)" : ""}
            </button>
            <button
              type="button"
              aria-pressed={blindAssignment.selectedLabel === "B"}
              className={`toggle-cell ${
                blindAssignment.selectedLabel === "B" ? "toggle-cell-ink" : ""
              }`}
              onClick={() => onSelectBlindLabel("B")}
            >
              Plan B{ratedPlans.B ? " (rated)" : ""}
            </button>
          </div>
          <span className="muted-text">
            {bothRated
              ? "Both plans rated. Selection reasons and plan methods are now shown."
              : "Rate both Plan A and Plan B before selection reasons and methods are shown."}
          </span>
        </div>

        <div className="rating-bar">
          <label htmlFor="rating-note-input" className="sr-only">
            Note on plan suitability
          </label>
          <input
            id="rating-note-input"
            type="text"
            placeholder={`Optional note for Plan ${blindAssignment.selectedLabel}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            type="button"
            className="btn-rule"
            onClick={() => {
              onSubmitBlindRating(true, notes);
              setNotes("");
            }}
          >
            Rate Plan {blindAssignment.selectedLabel}: Suitable
          </button>
          <button
            type="button"
            className="btn-rule"
            onClick={() => {
              onSubmitBlindRating(false, notes);
              setNotes("");
            }}
          >
            Rate Plan {blindAssignment.selectedLabel}: Not suitable
          </button>
          {currentPlanRated && !bothRated && (
            <span className="muted-text">
              Now switch to Plan {blindAssignment.selectedLabel === "A" ? "B" : "A"} and rate it.
            </span>
          )}
        </div>

        {bothRated && (
          <div className="reveal-line">
            <strong>Comparison results:</strong> Plan A was{" "}
            {formatModeLabel(blindAssignment.planAMode)}; Plan B was{" "}
            {formatModeLabel(blindAssignment.planBMode)}. Saved suitable ratings: Goal-matched{" "}
            {recommenderYes}/{recommenderTotal}, Random eligible {randomYes}/{randomTotal}.
          </div>
        )}
      </div>

      {actionMessage && (
        <div className="status-line" role="status">
          {actionMessage}
        </div>
      )}

      {activePlan.error ? (
        <div className="error-line" role="alert">
          <strong>No plan possible:</strong> {activePlan.error}
        </div>
      ) : (
        <>
          <div className="programme-meta">
            <span>
              <strong>Plan {blindAssignment.selectedLabel}:</strong> {activePlan.splitSummary}
            </span>
            {activePlan.volumeNote && <span className="muted-text">{activePlan.volumeNote}</span>}
            {activePlan.warnings.map((w, idx) => (
              <span key={idx} className="muted-text">
                {w}
              </span>
            ))}
          </div>

          <div className="week-strip" role="group" aria-label="Days of the week">
            {activePlan.days.map((day) => {
              const isSelected = day.day === selectedDay.day;
              return (
                <button
                  key={day.day}
                  type="button"
                  aria-pressed={isSelected}
                  className={`week-cell ${isSelected ? "week-cell-selected" : ""} ${
                    day.isRestDay ? "week-cell-rest" : ""
                  }`}
                  onClick={() => setSelectedDayNum(day.day)}
                >
                  <span className="week-cell-day">{day.dayName.slice(0, 3)}</span>
                  <span className="week-cell-focus">
                    {shortSplitName(day.splitLabel, day.isRestDay)}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div className="day-sheet" role="region" aria-label={selectedDay.dayName}>
              <div className="day-sheet-head">
                <h3>
                  {selectedDay.dayName} — {selectedDay.splitLabel}
                </h3>
              </div>

              {selectedDay.isRestDay ? (
                <p className="rest-row">
                  Rest day. Light walking or gentle stretching only.
                </p>
              ) : (
                <table className="log-table">
                  <thead>
                    <tr>
                      <th scope="col">Exercise</th>
                      <th scope="col">Sets x reps</th>
                      <th scope="col">Rest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDay.exercises.map((item) => (
                      <ExerciseCard
                        key={item.slotId}
                        day={selectedDay.day}
                        item={item}
                        currentFeedback={feedback[item.exercise.id]}
                        showExplanation={bothRated}
                        onSwap={onSwap}
                        onFeedback={onFeedback}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
