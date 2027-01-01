import React from "react";

/** Last line of defence: show a way out instead of a blank page. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  reset = () => {
    // Saved ratings are test results, so they are never deleted here.
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("frg_") && !key.startsWith("frg_blind_ratings"))
      .forEach((key) => window.localStorage.removeItem(key));
    window.location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="clipboard-sheet" role="alert">
        <h1>Something went wrong</h1>
        <p>Resetting clears your setup and saved plan. Your ratings are kept.</p>
        <button type="button" className="btn-main" onClick={this.reset}>
          Reset and reload
        </button>
      </div>
    );
  }
}
