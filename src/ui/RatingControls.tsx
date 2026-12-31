import React, { useState } from "react";

interface RatingControlsProps {
  label: "A" | "B";
  rated: boolean;
  bothRated: boolean;
  onSubmit: (suitable: boolean, notes: string) => void;
}

export const RatingControls: React.FC<RatingControlsProps> = ({
  label,
  rated,
  bothRated,
  onSubmit
}) => {
  const [notes, setNotes] = useState("");

  const submit = (suitable: boolean) => {
    onSubmit(suitable, notes);
    setNotes("");
  };

  return (
    <div className="rating-bar">
      <input
        type="text"
        aria-label={`Optional note for Plan ${label}`}
        placeholder={`Optional note for Plan ${label}`}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button type="button" className="pill" onClick={() => submit(true)}>
        Plan {label} is suitable
      </button>
      <button type="button" className="pill" onClick={() => submit(false)}>
        Plan {label} is not suitable
      </button>
      {rated && !bothRated && (
        <p className="rating-hint">
          Rated. Now switch to Plan {label === "A" ? "B" : "A"} and rate it too.
        </p>
      )}
    </div>
  );
};
