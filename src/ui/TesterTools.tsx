import React from "react";

interface TesterToolsProps {
  tester: number;
  ratingCount: number;
  onNewTester: () => void;
  onDownload: () => void;
  onClearRatings: () => void;
}

export const TesterTools: React.FC<TesterToolsProps> = ({
  tester,
  ratingCount,
  onNewTester,
  onDownload,
  onClearRatings
}) => (
  <details className="tester-tools">
    <summary>Organiser tools (tester {tester}, {ratingCount} ratings saved)</summary>
    <div className="tester-actions">
      <button
        type="button"
        className="pill"
        onClick={() => {
          if (window.confirm("Start a new tester? Setup, plans and feedback are reset. Ratings are kept.")) {
            onNewTester();
          }
        }}
      >
        New tester
      </button>
      <button type="button" className="pill" disabled={ratingCount === 0} onClick={onDownload}>
        Download ratings (CSV)
      </button>
      <button
        type="button"
        className="pill"
        disabled={ratingCount === 0}
        onClick={() => {
          if (window.confirm("Delete every saved rating and restart at tester 1?")) onClearRatings();
        }}
      >
        Delete all ratings
      </button>
    </div>
  </details>
);
