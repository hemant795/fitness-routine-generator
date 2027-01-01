import React, { useEffect, useState } from "react";

/** Counts down from a wall-clock end time, so a backgrounded tab stays accurate. */
export const RestTimer: React.FC<{ seconds: number }> = ({ seconds }) => {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(seconds);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        setEndsAt(null);
        setFinished(true);
        navigator.vibrate?.(300);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const toggle = () => {
    setFinished(false);
    setLeft(seconds);
    setEndsAt(endsAt === null ? Date.now() + seconds * 1000 : null);
  };

  return (
    <div className="rest-timer">
      <button type="button" className="pill" onClick={toggle}>
        {endsAt === null ? `Start ${seconds} s rest` : `Resting: ${left} s (stop)`}
      </button>
      <span role="status">{finished ? "Rest over. Start your next set." : ""}</span>
    </div>
  );
};
