import React from "react";

export const SafetyDisclaimer: React.FC = () => {
  return (
    <aside className="safety-banner" role="note" aria-label="Safety Disclaimer">
      <strong>Safety Notice:</strong> This tool generates general fitness routines for
      educational purposes only and is not medical advice. If you have any injuries,
      cardiovascular or chronic health concerns, or are new to intense exercise,{" "}
      <strong>consult a doctor or qualified healthcare professional before exercising.</strong>{" "}
      Stop immediately if you feel pain, dizziness, or shortness of breath.
    </aside>
  );
};
