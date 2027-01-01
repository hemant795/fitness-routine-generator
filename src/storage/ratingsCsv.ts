import type { BlindRatingRecord } from "../types/fitness";

const HEADER = [
  "tester", "time", "plan", "method", "goal", "level", "training_days",
  "equipment", "suitable", "note", "exercises"
];

function cell(value: string | number | undefined): string {
  let text = String(value ?? "");
  // Stop spreadsheet apps from running a typed note as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function ratingsToCsv(ratings: BlindRatingRecord[]): string {
  const rows = ratings.map((r) =>
    [
      r.tester, r.timestamp, r.planLabel, r.mode, r.goal, r.level, r.trainingDays,
      r.equipment, r.suitable ? "yes" : "no", r.notes, r.exercises
    ].map(cell).join(",")
  );
  return [HEADER.join(","), ...rows].join("\r\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
