import React, { useState } from "react";
import { getExerciseImageUrl } from "../data/exerciseLoader";
import type { FeedbackRating, PlannedExercise, Weekday } from "../types/fitness";
import {
  capitalizeFirst,
  formatCommaList,
  formatPlainExplanation
} from "./formatText";

interface ExerciseCardProps {
  day: Weekday;
  item: PlannedExercise;
  currentFeedback?: FeedbackRating;
  showExplanation: boolean;
  onSwap: (day: Weekday, slotId: string) => void;
  onFeedback: (day: Weekday, slotId: string, rating: FeedbackRating) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  day,
  item,
  currentFeedback,
  showExplanation,
  onSwap,
  onFeedback
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const { exercise, prescription, explanation, bucket } = item;
  const detailId = `detail-${item.slotId}`;

  return (
    <>
      <tr className={isOpen ? "row-main row-main-open" : "row-main"}>
        <td data-label="Exercise" className="cell-exercise">
          <div className="exercise-line">
            <button
              type="button"
              className="row-toggle"
              aria-expanded={isOpen}
              aria-controls={detailId}
              onClick={() => setIsOpen((prev) => !prev)}
            >
              <span className="exercise-name">{exercise.name}</span>
              <span className="row-toggle-text">{isOpen ? "Close" : "Open"}</span>
            </button>
            <div className="exercise-meta">
              {capitalizeFirst(bucket)} · {capitalizeFirst(exercise.level)} ·{" "}
              {formatCommaList(exercise.requiredEquipment)} ·{" "}
              {formatCommaList(exercise.primaryMuscles)}
            </div>
          </div>
        </td>
        <td data-label="Sets x reps" className="cell-num">
          {prescription.sets} x {prescription.reps}
        </td>
        <td data-label="Rest" className="cell-num">
          {prescription.restSeconds} s
        </td>
      </tr>

      {isOpen && (
        <tr id={detailId} className="row-detail">
          <td colSpan={3}>
            <div className="detail-panel">
              <div className="detail-muscles">
                <span>
                  <strong>Primary muscles:</strong> {formatCommaList(exercise.primaryMuscles)}
                </span>
                {exercise.secondaryMuscles.length > 0 && (
                  <span>
                    <strong>Secondary muscles:</strong>{" "}
                    {formatCommaList(exercise.secondaryMuscles)}
                  </span>
                )}
              </div>

              {showExplanation && (
                <p className="detail-reason">
                  <strong>Why picked:</strong> {formatPlainExplanation(explanation)}
                </p>
              )}

              {exercise.images.length > 0 && (
                <div className="detail-images">
                  {exercise.images.slice(0, 2).map((img) => (
                    <img
                      key={img}
                      src={getExerciseImageUrl(img)}
                      alt={`${exercise.name} form guide`}
                      loading="lazy"
                    />
                  ))}
                </div>
              )}

              {exercise.instructions.length > 0 && (
                <ol className="detail-steps">
                  {exercise.instructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              )}

              <div className="detail-actions">
                <button
                  type="button"
                  className="btn-rule"
                  onClick={() => onSwap(day, item.slotId)}
                >
                  Swap
                </button>
                <button
                  type="button"
                  aria-pressed={currentFeedback === "too_easy"}
                  className={`btn-rule ${currentFeedback === "too_easy" ? "btn-rule-ink" : ""}`}
                  onClick={() => onFeedback(day, item.slotId, "too_easy")}
                >
                  Too easy
                </button>
                <button
                  type="button"
                  aria-pressed={currentFeedback === "too_hard"}
                  className={`btn-rule ${currentFeedback === "too_hard" ? "btn-rule-ink" : ""}`}
                  onClick={() => onFeedback(day, item.slotId, "too_hard")}
                >
                  Too hard
                </button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};
