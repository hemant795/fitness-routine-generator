import React, { useMemo } from "react";
import { runTestProfileSuite } from "../testing/testProfiles";
import type { CatalogMeta, NormalizedExercise } from "../types/fitness";
import { formatPlainCheckLabel } from "./formatText";

interface TestProfilesPageProps {
  catalog: NormalizedExercise[];
  meta: CatalogMeta;
  onBack: () => void;
}

export const TestProfilesPage: React.FC<TestProfilesPageProps> = ({
  catalog,
  meta,
  onBack
}) => {
  const results = useMemo(() => runTestProfileSuite(catalog, meta), [catalog, meta]);
  const passedCount = results.filter((r) => r.passed).length;

  return (
    <section className="sheet-section" aria-labelledby="tests-heading">
      <div className="section-head-split">
        <h2 id="tests-heading">
          Test profiles ({passedCount}/{results.length} passed)
        </h2>
        <button type="button" className="btn-link" onClick={onBack}>
          Back to logbook
        </button>
      </div>

      <p className="muted-text">
        Automated checks across 12 schedules and equipment combinations against the loaded
        exercise list.
      </p>

      <div className="test-list">
        {results.map((res) => (
          <article key={res.profileId} className="test-entry">
            <div className="test-entry-head">
              <strong>{res.name}</strong>
              <span className="test-status">
                {res.passed ? "Pass" : "Fail"} ({res.durationMs.toFixed(1)} ms)
              </span>
            </div>
            <p className="muted-text">{res.description}</p>
            <ul className="test-checks">
              {res.checks.map((c, idx) => (
                <li key={idx}>
                  <strong>{c.passed ? "Pass" : "Fail"}</strong> — {formatPlainCheckLabel(c.label)}:{" "}
                  {c.detail}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
};
