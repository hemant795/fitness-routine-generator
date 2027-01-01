/** Finished workouts and the weekly streak. Dates are local calendar days (YYYY-MM-DD). */
export interface Completion {
  date: string;
  /** Plan weekday that was finished: 0 = Monday ... 6 = Sunday. */
  day: number;
}

export function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The Monday that starts the week containing `date`. */
export function weekStart(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return toDateKey(monday);
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function doneThisWeek(done: Completion[], today: Date): Set<number> {
  const current = weekStart(today);
  return new Set(
    done.filter((c) => weekStart(parseDateKey(c.date)) === current).map((c) => c.day)
  );
}

/** Consecutive weeks with at least one workout. An empty current week does not break it yet. */
export function weeklyStreak(done: Completion[], today: Date): number {
  const weeks = new Set(done.map((c) => weekStart(parseDateKey(c.date))));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!weeks.has(weekStart(cursor))) cursor.setDate(cursor.getDate() - 7);

  let streak = 0;
  while (weeks.has(weekStart(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}
