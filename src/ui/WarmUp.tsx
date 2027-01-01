import React from "react";

const STEPS = [
  "March or jog on the spot for 2 minutes",
  "Arm circles, 10 each way",
  "Hip circles, 10 each way",
  "Leg swings, 10 each side",
  "Slow, shallow squats, 10 times"
];

export const WarmUp: React.FC = () => (
  <div className="story-center">
    <h2 className="story-title">Warm up first.</h2>
    <p className="story-lead">About 5 easy minutes. Skip anything that hurts.</p>
    <ol className="warmup">
      {STEPS.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  </div>
);
