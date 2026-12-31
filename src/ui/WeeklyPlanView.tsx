import React, { useState } from "react";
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
  feedback: ExerciseFeedbackMap;
  ratings: BlindRatingRecord[];
  canReveal: boolean;
  onSelectBlindLabel: (label: "A" | "B") => void;
  onSwap: (day: Weekday, slotId: string) => void;
  onFeedback: (day: Weekday, slotId: string, rating: FeedbackRating) => void;
  onSubmitBlindRating: (suitable: boolean, notes: string) => void;
  actionMessage: string | null;
}

export const WeeklyPlanView: React.FC<WeeklyPlanViewProps> = ({
  planA,
  planB,
  blindAssignment,
  feedback,
  ratings,
  canReveal,
  onSelectBlindLabel,
  onSwap,
  onFeedback,
  onSubmitBlindRating,
  actionMessage
}) => {
  const [notes, setNotes] = useState("");
  const [revealIdentities, setRevealIdentities] = useState(false);

  const activePlan = blindAssignment.selectedLabel === "A" ? planA : planB;

  if (!activePlan) {
    return (
      <section className="card">
        <p>Select your preferences and click &ldquo;Generate Weekly Plan&rdquo;.</p>
      </section>
    );
  }

  const recommenderYes = ratings.filter((r) => r.mode === "recommender" && r.suitable).length;
  const recommenderTotal = ratings.filter((r) => r.mode === "recommender").length;
  const baselineYes = ratings.filter((r) => r.mode === "random_baseline" && r.suitable).length;
  const baselineTotal = ratings.filter((r) => r.mode === "random_baseline").length;

  return (
    <section className="plan-section">
      <div className="card blind-bar">
        <div>
          <strong>Blind Comparison Mode:</strong> Rate Plan A vs Plan B without knowing which
          uses the recommender and which uses the random baseline.
        </div>
        <div className="blind-controls">
          <button
            type="button"
            className={`chip ${blindAssignment.selectedLabel === "A" ? "chip-active" : ""}`}
            onClick={() => onSelectBlindLabel("A")}
          >
            Plan A
          </button>
          <button
            type="button"
            className={`chip ${blindAssignment.selectedLabel === "B" ? "chip-active" : ""}`}
            onClick={() => onSelectBlindLabel("B")}
          >
            Plan B
          </button>
          <button
            type="button"
            className="btn-link"
            disabled={!canReveal}
            onClick={() => setRevealIdentities((v) => !v)}
          >
            {!canReveal ? "Rate both plans to reveal" : revealIdentities ? "Hide reveal" : "Reveal"}
          </button>
        </div>

        {canReveal && revealIdentities && (
          <p className="hint">
            Plan A = <strong>{blindAssignment.planAMode}</strong> | Plan B ={" "}
            <strong>{blindAssignment.planBMode}</strong>. Logged suitability: Recommender{" "}
            {recommenderYes}/{recommenderTotal} vs Random Baseline {baselineYes}/{baselineTotal}.
          </p>
        )}

        <div className="rating-row">
          <input
            type="text"
            placeholder="Optional tester note on suitability..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onSubmitBlindRating(true, notes);
              setNotes("");
            }}
          >
            Rate Suitable
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onSubmitBlindRating(false, notes);
              setNotes("");
            }}
          >
            Rate Not Suitable
          </button>
        </div>
      </div>

      {actionMessage && <div className="notice-box">{actionMessage}</div>}

      {activePlan.error ? (
        <div className="error-box" role="alert">
          <strong>Unable to Generate Plan:</strong> {activePlan.error}
        </div>
      ) : (
        <>
          <div className="card plan-summary">
            <h3>
              Plan {blindAssignment.selectedLabel}: {activePlan.splitSummary}
            </h3>
            {activePlan.volumeNote && <p className="hint">{activePlan.volumeNote}</p>}
            {activePlan.warnings.length > 0 && (
              <ul className="warnings-list">
                {activePlan.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="week-grid">
            {activePlan.days.map((day) => (
              <div key={day.day} className={`card day-card ${day.isRestDay ? "rest-day" : ""}`}>
                <div className="day-header">
                  <h3>{day.dayName}</h3>
                  <span>{day.splitLabel}</span>
                </div>

                {day.isRestDay ? (
                  <p className="rest-text">
                    Rest day — light walking or gentle mobility encouraged for recovery.
                  </p>
                ) : (
                  <div className="day-exercises">
                    {day.exercises.map((item) => (
                      <ExerciseCard
                        key={item.slotId}
                        day={day.day}
                        item={item}
                        currentFeedback={feedback[item.exercise.id]}
                        showExplanation={canReveal && revealIdentities}
                        onSwap={onSwap}
                        onFeedback={onFeedback}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
