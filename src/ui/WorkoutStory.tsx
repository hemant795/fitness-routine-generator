import React, { useEffect, useRef, useState } from "react";
import { getExerciseImageUrl } from "../data/exerciseLoader";
import type {
  ExerciseFeedbackMap,
  FeedbackRating,
  PlanDay,
  PlannedExercise,
  Weekday
} from "../types/fitness";
import {
  capitalizeFirst,
  formatCommaList,
  formatPlainExplanation,
  formatPrescription
} from "./formatText";
import { RestTimer } from "./RestTimer";
import { WarmUp } from "./WarmUp";

interface WorkoutStoryProps {
  day: PlanDay;
  planLabel: "A" | "B";
  planRated: boolean;
  feedback: ExerciseFeedbackMap;
  showExplanation: boolean;
  actionMessage: string | null;
  rating: React.ReactNode;
  onSwap: (day: Weekday, slotId: string) => void;
  onFeedback: (day: Weekday, slotId: string, rating: FeedbackRating) => void;
  done: boolean;
  onFinish: () => void;
  onClose: () => void;
}

const MOVE_THEMES = ["theme-pink", "theme-lime", "theme-orange", "theme-cyan"];

export const WorkoutStory: React.FC<WorkoutStoryProps> = ({
  day,
  planLabel,
  planRated,
  feedback,
  showExplanation,
  actionMessage,
  rating,
  onSwap,
  onFeedback,
  done,
  onFinish,
  onClose
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [card, setCard] = useState(0);
  const [showSteps, setShowSteps] = useState(false);
  const [acted, setActed] = useState(false);

  const moves = day.exercises;
  // Cards: 0 intro, 1 warm-up, then one per move, then the recap.
  const recapCard = moves.length + 2;
  const moveNumber = card - 1;
  const move: PlannedExercise | undefined = moves[moveNumber - 1];
  const totalSets = moves.reduce((sum, m) => sum + m.prescription.sets, 0);

  const theme =
    card === 0
      ? "theme-indigo"
      : card === 1
        ? "theme-cyan"
        : card === recapCard
          ? "theme-night"
          : MOVE_THEMES[(moveNumber - 1) % MOVE_THEMES.length];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    nextRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Closing through the dialog returns focus to the button that opened it.
  const close = () => dialogRef.current?.close();

  const goTo = (next: number) => {
    setCard(Math.max(0, Math.min(recapCard, next)));
    setShowSteps(false);
    setActed(false);
    dialogRef.current?.scrollTo(0, 0);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowRight") goTo(card + 1);
    if (event.key === "ArrowLeft") goTo(card - 1);
  };

  const giveFeedback = (value: FeedbackRating) => {
    if (!move) return;
    onFeedback(day.day, move.slotId, value);
    setActed(true);
  };

  const prescription = move ? formatPrescription(move.prescription) : null;

  return (
    <dialog
      ref={dialogRef}
      className={`story ${theme}`}
      aria-label={`${day.dayName} workout, Plan ${planLabel}`}
      onClose={onClose}
      onKeyDown={handleKeyDown}
    >
      <div className="story-frame">
        <div className="story-bars">
          {Array.from({ length: recapCard + 1 }, (_, i) => (
            <button
              key={i}
              type="button"
              className={i <= card ? "story-bar story-bar-on" : "story-bar"}
              aria-label={`Go to card ${i + 1} of ${recapCard + 1}`}
              aria-current={i === card ? "step" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <div className="story-top">
          <span>
            Plan {planLabel}, {day.dayName}
          </span>
          <button type="button" className="story-close" onClick={close}>
            Close
          </button>
        </div>

        <div className="story-card" key={card}>
          {card === 0 && (
            <div className="story-center">
              <p className="story-lead">Your {day.dayName} is ready</p>
              <h2 className="story-huge">{totalSets} sets</h2>
              <p className="story-lead">
                {moves.length} moves. {day.splitLabel.replace(/\s*\(.*?\)/, "")}.
              </p>
            </div>
          )}

          {card === 1 && <WarmUp />}

          {move && prescription && (
            <div className={showSteps ? "story-move story-move-open" : "story-move"}>
              {move.exercise.images[0] && (
                <div className="story-photo">
                  <img
                    crossOrigin="anonymous"
                        src={getExerciseImageUrl(move.exercise.images[0])}
                    alt={`${move.exercise.name}, starting position`}
                  />
                </div>
              )}
              <div className="story-info">
                <p className="story-kicker">
                  Move {moveNumber} of {moves.length},{" "}
                  {formatCommaList(move.exercise.primaryMuscles).toLowerCase()}
                </p>
                <h2 className="story-name">{move.exercise.name}</h2>
                <p className="story-numbers">
                  <span className="story-big">{prescription.headline}</span>
                  <span>
                    {prescription.unit}, {move.prescription.restSeconds} s rest
                  </span>
                </p>

                <div className="story-actions">
                  <RestTimer
                    key={move.slotId + move.exercise.id}
                    seconds={move.prescription.restSeconds}
                  />
                  <button
                    type="button"
                    className="pill"
                    aria-expanded={showSteps}
                    onClick={() => setShowSteps((open) => !open)}
                  >
                    {showSteps ? "Hide steps" : "How to do it"}
                  </button>
                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      onSwap(day.day, move.slotId);
                      setActed(true);
                    }}
                  >
                    Swap exercise
                  </button>
                  {(["too_easy", "too_hard"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="pill"
                      aria-pressed={feedback[move.exercise.id] === value}
                      onClick={() => giveFeedback(value)}
                    >
                      {value === "too_easy" ? "Too easy" : "Too hard"}
                    </button>
                  ))}
                </div>

                {acted && actionMessage && (
                  <p className="story-status" role="status">
                    {actionMessage}
                  </p>
                )}

                {showExplanation && (
                  <p>
                    <strong>Why picked:</strong> {formatPlainExplanation(move.explanation)}
                  </p>
                )}

                {showSteps && (
                  <div className="story-steps">
                    <p>
                      Level: {capitalizeFirst(move.exercise.level)}. Equipment:{" "}
                      {formatCommaList(move.exercise.requiredEquipment)}.
                    </p>
                    {move.exercise.images[1] && (
                      <img
                        crossOrigin="anonymous"
                        src={getExerciseImageUrl(move.exercise.images[1])}
                        alt={`${move.exercise.name}, finishing position`}
                      />
                    )}
                    {move.exercise.instructions.length > 0 ? (
                      <ol>
                        {move.exercise.instructions.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    ) : (
                      <p>The exercise dataset has no written steps for this one.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {card === recapCard && (
            <div className="story-center">
              <h2 className="story-title">{day.dayName}, nice work.</h2>
              <ul className="story-recap">
                {moves.map((m, i) => (
                  <li key={m.slotId}>
                    <span>{m.exercise.name}</span>
                    <span className={`dot ${MOVE_THEMES[i % MOVE_THEMES.length]}`}>
                      {formatCommaList(m.exercise.primaryMuscles)}
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" className="pill finish" disabled={done} onClick={onFinish}>
                {done ? `${day.dayName} marked done` : `Mark ${day.dayName} done`}
              </button>
              <p className="story-lead">Is this whole week right for you?</p>
              {rating}
              {planRated && (
                <p className="story-status" role="status">
                  Rating saved for Plan {planLabel}.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="story-nav">
          <button type="button" className="pill" disabled={card === 0} onClick={() => goTo(card - 1)}>
            Back
          </button>
          <button
            type="button"
            ref={nextRef}
            className="story-next"
            onClick={() => (card === recapCard ? close() : goTo(card + 1))}
          >
            {card === 0
              ? "Start"
              : card === recapCard - 1
                ? "Finish"
                : card === recapCard
                  ? "See the whole week"
                  : card === 1
                    ? "Start moves"
                    : "Next move"}
          </button>
        </div>
        <p className="story-safety">Not medical advice. Stop if you feel pain or dizziness.</p>
      </div>
    </dialog>
  );
};
