import React, { useMemo } from "react";
import { runTestProfileSuite } from "../testing/testProfiles";
import type { CatalogMeta, NormalizedExercise } from "../types/fitness";

interface TestProfilesPageProps {
  catalog: NormalizedExercise[];
  meta: CatalogMeta;
}

export const TestProfilesPage: React.FC<TestProfilesPageProps> = ({ catalog, meta }) => {
  const results = useMemo(() => runTestProfileSuite(catalog, meta), [catalog, meta]);
  const passedCount = results.filter((r) => r.passed).length;

  return (
    <section className="card">
      <h2>Automated Test Profiles ({passedCount}/{results.length} Passed)</h2>
      <p className="hint">
        Runs all 12 edge-case profiles directly against the loaded dataset, verifying 100% hard
        filter compliance, consecutive-day recovery (including Sun→Mon), and &lt;3s latency.
      </p>

      <div className="test-results-list">
        {results.map((res) => (
          <article
            key={res.profileId}
            className={`test-item ${res.passed ? "test-pass" : "test-fail"}`}
          >
            <div className="test-item-header">
              <strong>{res.name}</strong>
              <span className={`badge ${res.passed ? "badge-pass" : "badge-fail"}`}>
                {res.passed ? "PASS" : "FAIL"} ({res.durationMs.toFixed(1)} ms)
              </span>
            </div>
            <p className="hint">{res.description}</p>
            <ul>
              {res.checks.map((c, idx) => (
                <li key={idx}>
                  {c.passed ? "✓" : "✗"} <strong>{c.label}:</strong> {c.detail}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
};
