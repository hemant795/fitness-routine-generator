import React from "react";
import { WEEKDAY_NAMES } from "../planner/weeklyPlanner";
import type { CatalogMeta, Goal, Level, UserProfile, Weekday } from "../types/fitness";

interface ProfileFormProps {
  profile: UserProfile;
  meta: CatalogMeta;
  onChange: (next: UserProfile) => void;
  onGenerate: () => void;
}

const GOALS: Array<{ value: Goal; label: string }> = [
  { value: "strength", label: "Strength" },
  { value: "muscle_gain", label: "Muscle Gain" },
  { value: "general_fitness", label: "General Fitness" },
  { value: "endurance", label: "Endurance" }
];

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const ProfileForm: React.FC<ProfileFormProps> = ({
  profile,
  meta,
  onChange,
  onGenerate
}) => {
  const allEquipment = Array.from(
    new Set([...meta.equipmentOptions, ...meta.overrideEquipmentOptions])
  ).sort();

  const toggleEquipment = (eq: string) => {
    const exists = profile.availableEquipment.includes(eq);
    const nextEq = exists
      ? profile.availableEquipment.filter((x) => x !== eq)
      : [...profile.availableEquipment, eq];
    onChange({ ...profile, availableEquipment: nextEq });
  };

  const toggleDay = (day: Weekday) => {
    const exists = profile.trainingDays.includes(day);
    const nextDays = exists
      ? profile.trainingDays.filter((d) => d !== day)
      : [...profile.trainingDays, day].sort((a, b) => a - b);
    onChange({ ...profile, trainingDays: nextDays });
  };

  return (
    <section className="card form-card">
      <h2>Your Training Profile</h2>

      <div className="form-grid">
        <label className="field">
          <span>Goal</span>
          <select
            value={profile.goal}
            onChange={(e) => onChange({ ...profile, goal: e.target.value as Goal })}
          >
            {GOALS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Experience Level (includes this level &amp; below)</span>
          <select
            value={profile.level}
            onChange={(e) => onChange({ ...profile, level: e.target.value as Level })}
          >
            {meta.levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="field">
        <span>Available Equipment (multi-select)</span>
        <div className="chip-grid">
          {allEquipment.map((eq) => {
            const active = profile.availableEquipment.includes(eq);
            const isOverrideTag = meta.overrideEquipmentOptions.includes(eq);
            return (
              <button
                key={eq}
                type="button"
                className={`chip ${active ? "chip-active" : ""}`}
                onClick={() => toggleEquipment(eq)}
                title={
                  isOverrideTag
                    ? "Extra equipment required by certain body-only movements"
                    : "Dataset equipment"
                }
              >
                {eq}
                {isOverrideTag ? " *" : ""}
              </button>
            );
          })}
        </div>
        <small className="hint">
          * Extra equipment tagged from exercise names and instructions
          (bench, bar, box, rack, partner). Null-equipment exercises are always excluded.
        </small>
      </div>

      <div className="field">
        <span>Training Days</span>
        <div className="chip-grid">
          {WEEKDAYS.map((day) => {
            const active = profile.trainingDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                className={`chip ${active ? "chip-active" : ""}`}
                onClick={() => toggleDay(day)}
              >
                {WEEKDAY_NAMES[day].slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="actions-row">
        <button type="button" className="btn-primary" onClick={onGenerate}>
          Generate Weekly Plan
        </button>
      </div>
    </section>
  );
};
