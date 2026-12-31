import React from "react";

export const SafetyDisclaimer: React.FC = () => {
  return (
    <aside className="safety-strip" role="note" aria-label="Safety notice">
      <strong>Safety notice:</strong> General training information only, not medical advice.
      Consult a doctor before exercising if you have health concerns or injuries, and stop if
      you feel pain or dizziness.
    </aside>
  );
};
