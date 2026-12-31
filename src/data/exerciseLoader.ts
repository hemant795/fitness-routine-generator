import type { CatalogMeta, NormalizedExercise, RawExercise } from "../types/fitness";
import { normalizeCatalog } from "./catalogMeta";

export const EXERCISES_JSON_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";

export const IMAGE_URL_PREFIX =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

export function getExerciseImageUrl(relativePath: string): string {
  return `${IMAGE_URL_PREFIX}${relativePath.replace(/^\/+/, "")}`;
}

export interface LoadedCatalog {
  exercises: NormalizedExercise[];
  meta: CatalogMeta;
  nullEquipmentCount: number;
  overriddenBodyOnlyCount: number;
}

export async function loadExerciseCatalog(
  url: string = EXERCISES_JSON_URL
): Promise<LoadedCatalog> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch exercise catalog (${response.status} ${response.statusText}).`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Invalid exercise catalog format: expected a JSON array.");
  }

  const rawExercises = data as RawExercise[];
  const { exercises, meta } = normalizeCatalog(rawExercises);

  return {
    exercises,
    meta,
    nullEquipmentCount: rawExercises.filter((e) => e.equipment === null).length,
    overriddenBodyOnlyCount: exercises.filter((e) => e.overrideTags.length > 0).length
  };
}
