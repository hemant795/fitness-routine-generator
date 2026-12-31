import React, { useState } from "react";
import { getExerciseImageUrl } from "../data/exerciseLoader";
import type { FeedbackRating, PlannedExercise, Weekday } from "../types/fitness";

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
  const [showInstructions, setShowInstructions] = useState(false);
  const { exercise, prescription, explanation, bucket } = item;

  return (
    <article className="exercise-card">
      <div className="exercise-header">
        <div>
          <span className={`badge badge-${bucket}`}>{bucket.toUpperCase()}</span>
          <span className="badge badge-muted">{exercise.level}</span>
          <span className="badge badge-muted">{exercise.requiredEquipment.join(" + ")}</span>
          <h4>{exercise.name}</h4>
        </div>
        <div className="prescription">
          <strong>
            {prescription.sets} sets × {prescription.reps}
          </strong>
          <span>Rest: {prescription.restSeconds}s</span>
        </div>
      </div>

      <div className="muscles-row">
        <span>
          <strong>Primary:</strong> {exercise.primaryMuscles.join(", ") || "—"}
        </span>
        {exercise.secondaryMuscles.length > 0 && (
          <span>
            <strong>Secondary:</strong> {exercise.secondaryMuscles.join(", ")}
          </span>
        )}
      </div>

      {showExplanation && <p className="explanation">{explanation}</p>}

      {exercise.images.length > 0 && (
        <div className="exercise-images">
          {exercise.images.slice(0, 2).map((img) => (
            <img
              key={img}
              src={getExerciseImageUrl(img)}
              alt={`${exercise.name} demonstration`}
              loading="lazy"
            />
          ))}
        </div>
      )}

      <div className="exercise-actions">
        <button type="button" className="btn-secondary" onClick={() => onSwap(day, item.slotId)}>
          Swap
        </button>
        <button
          type="button"
          className={`btn-secondary ${currentFeedback === "too_easy" ? "btn-active" : ""}`}
          onClick={() => onFeedback(day, item.slotId, "too_easy")}
        >
          Too easy
        </button>
        <button
          type="button"
          className={`btn-secondary ${currentFeedback === "too_hard" ? "btn-active" : ""}`}
          onClick={() => onFeedback(day, item.slotId, "too_hard")}
        >
          Too hard
        </button>
        <button
          type="button"
          className="btn-link"
          onClick={() => setShowInstructions((prev) => !prev)}
        >
          {showInstructions ? "Hide instructions" : "Show instructions"}
        </button>
      </div>

      {showInstructions && (
        <ol className="instructions-list">
          {exercise.instructions.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>
      )}
    </article>
  );
};
