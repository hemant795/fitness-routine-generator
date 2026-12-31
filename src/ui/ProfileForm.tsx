import React from "react";
import { WEEKDAY_NAMES } from "../planner/weeklyPlanner";
import type { CatalogMeta, Goal, Level, UserProfile, Weekday } from "../types/fitness";
import { capitalizeFirst, formatOptionLabel } from "./formatText";

interface ProfileFormProps {
  profile: UserProfile;
  meta: CatalogMeta;
  onChange: (next: UserProfile) => void;
  onGenerate: () => void;
}

const GOALS: Array<{ value: Goal; label: string }> = [
  { value: "strength", label: "Strength" },
  { value: "muscle_gain", label: "Muscle gain" },
  { value: "general_fitness", label: "General fitness" },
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
    <section className="sheet-section" aria-labelledby="profile-heading">
      <div className="section-head">
        <h2 id="profile-heading">Training setup</h2>
      </div>

      <div className="setup-row">
        <label className="field" htmlFor="goal-select">
          <span className="field-label">Goal</span>
          <select
            id="goal-select"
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

        <label className="field" htmlFor="level-select">
          <span className="field-label">Level (includes easier levels)</span>
          <select
            id="level-select"
            value={profile.level}
            onChange={(e) => onChange({ ...profile, level: e.target.value as Level })}
          >
            {meta.levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {capitalizeFirst(lvl)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="field-group">
        <legend className="field-label">Available equipment</legend>
        <div className="option-grid">
          {allEquipment.map((eq) => {
            const active = profile.availableEquipment.includes(eq);
            return (
              <button
                key={eq}
                type="button"
                aria-pressed={active}
                className={`toggle-cell ${active ? "toggle-cell-ink" : ""}`}
                onClick={() => toggleEquipment(eq)}
              >
                {formatOptionLabel(eq)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend className="field-label">Training days</legend>
        <div className="day-picker-grid">
          {WEEKDAYS.map((day) => {
            const active = profile.trainingDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                aria-label={`${WEEKDAY_NAMES[day]}, ${active ? "selected" : "rest day"}`}
                className={`toggle-cell ${active ? "toggle-cell-accent" : ""}`}
                onClick={() => toggleDay(day)}
              >
                {WEEKDAY_NAMES[day].slice(0, 3)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="action-bar">
        <button type="button" className="btn-main" onClick={onGenerate}>
          Generate plan
        </button>
      </div>
    </section>
  );
};
