import React, { useEffect, useState } from "react";
import type {
  BlindAssignment,
  BlindRatingRecord,
  ExerciseFeedbackMap,
  FeedbackRating,
  Weekday,
  WeeklyPlan
} from "../types/fitness";
import { RatingControls } from "./RatingControls";
import { doneThisWeek, weeklyStreak, type Completion } from "../storage/progress";
import { WorkoutStory } from "./WorkoutStory";
import { formatPrescription } from "./formatText";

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
  completions: Completion[];
  onFinishDay: (day: Weekday) => void;
}

function formatModeLabel(mode: "recommender" | "random_baseline"): string {
  return mode === "recommender" ? "Goal-matched plan" : "Random eligible plan";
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
  actionMessage,
  completions,
  onFinishDay
}) => {
  const activePlan = blindAssignment.selectedLabel === "A" ? planA : planB;
  const bothRated = ratedPlans.A && ratedPlans.B;
  const [openDay, setOpenDay] = useState<Weekday | null>(null);

  // A regenerated or switched plan closes any open workout.
  useEffect(() => {
    setOpenDay(null);
  }, [activePlan?.id]);

  if (!activePlan) {
    return (
      <section className="sheet-section">
        <p>Choose your setup and press Generate plan.</p>
      </section>
    );
  }

  const recommenderYes = ratings.filter((r) => r.mode === "recommender" && r.suitable).length;
  const recommenderTotal = ratings.filter((r) => r.mode === "recommender").length;
  const randomYes = ratings.filter((r) => r.mode === "random_baseline" && r.suitable).length;
  const randomTotal = ratings.filter((r) => r.mode === "random_baseline").length;

  const label = blindAssignment.selectedLabel;
  const trainingDays = activePlan.days.filter((d) => !d.isRestDay);
  const restDays = activePlan.days.filter((d) => d.isRestDay);
  const storyDay = trainingDays.find((d) => d.day === openDay);
  const done = doneThisWeek(completions, new Date());
  const streak = weeklyStreak(completions, new Date());

  const rating = (
    <RatingControls
      key={label}
      label={label}
      rated={ratedPlans[label]}
      bothRated={bothRated}
      onSubmit={onSubmitBlindRating}
    />
  );

  return (
    <section className="week" aria-labelledby="week-heading">
      <div className="week-head">
        <h2 id="week-heading">Your week</h2>
        <div className="blind-tabs" role="group" aria-label="Blind plan switcher">
          {(["A", "B"] as const).map((option) => (
            <button
              key={option}
              type="button"
              className="pill"
              aria-pressed={label === option}
              onClick={() => onSelectBlindLabel(option)}
            >
              Plan {option}
              {ratedPlans[option] ? " (rated)" : ""}
            </button>
          ))}
        </div>
      </div>

      {activePlan.error ? (
        <div className="notice" role="alert">
          <strong>No plan possible:</strong> {activePlan.error}
        </div>
      ) : (
        <>
          <p className="week-summary">
            {[activePlan.splitSummary, activePlan.volumeNote, ...activePlan.warnings]
              .filter((text): text is string => Boolean(text))
              .map((text) => (/[.!?]$/.test(text) ? text : `${text}.`))
              .join(" ")}
          </p>

          {streak > 0 && (
            <p className="streak">
              {streak}-week streak. {done.size} of {trainingDays.length} workouts done this week.
            </p>
          )}

          <div className="day-grid">
            {trainingDays.map((day) => (
              <article key={day.day} className="day-card">
                <h3>
                  {day.dayName}
                  {done.has(day.day) && <span className="done-tag">Done</span>}
                </h3>
                <ul>
                  {day.exercises.map((item) => {
                    const p = formatPrescription(item.prescription);
                    return (
                      <li key={item.slotId}>
                        <span>{item.exercise.name}</span>
                        <span className="day-amount">
                          {p.unit === "minutes" ? `${p.headline} min` : p.headline}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className="start" onClick={() => setOpenDay(day.day)}>
                  Start {day.dayName}
                </button>
              </article>
            ))}
          </div>

          {restDays.length > 0 && (
            <p className="week-summary">
              Rest on {restDays.map((d) => d.dayName).join(", ")}. Light walking or gentle
              stretching only.
            </p>
          )}
        </>
      )}

      {!activePlan.error && (
        <div className="rating-panel">
          <h3>Is this plan right for you?</h3>
          <p>
            {bothRated
              ? "Both plans rated. Selection reasons and plan methods are now shown."
              : "Rate both Plan A and Plan B to see how each one was made."}
          </p>
          {rating}
          {bothRated && (
            <p>
              <strong>Results:</strong> Plan A was {formatModeLabel(blindAssignment.planAMode)};
              Plan B was {formatModeLabel(blindAssignment.planBMode)}. Saved suitable ratings:
              Goal-matched {recommenderYes}/{recommenderTotal}, Random eligible {randomYes}/
              {randomTotal}.
            </p>
          )}
        </div>
      )}

      {actionMessage && (
        <div className="notice" role="status">
          {actionMessage}
        </div>
      )}

      {storyDay && (
        <WorkoutStory
          day={storyDay}
          planLabel={label}
          planRated={ratedPlans[label]}
          feedback={feedback}
          showExplanation={bothRated}
          actionMessage={actionMessage}
          rating={rating}
          onSwap={onSwap}
          onFeedback={onFeedback}
          done={done.has(storyDay.day)}
          onFinish={() => onFinishDay(storyDay.day)}
          onClose={() => setOpenDay(null)}
        />
      )}
    </section>
  );
};
