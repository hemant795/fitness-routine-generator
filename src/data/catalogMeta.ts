import type { CatalogMeta, Level, NormalizedExercise, RawExercise } from "../types/fitness";
import { inferMovementBucket } from "../planner/muscleBuckets";
import { resolveOverrideTags } from "./equipmentOverrides";

const LEVEL_ORDER: Record<Level, number> = {
  beginner: 0,
  intermediate: 1,
  expert: 2
};

export function isKnownLevel(value: string): value is Level {
  return value === "beginner" || value === "intermediate" || value === "expert";
}

export function getLevelRank(level: string): number {
  if (isKnownLevel(level)) return LEVEL_ORDER[level];
  return 99;
}

export function normalizeCatalog(rawExercises: RawExercise[]): {
  exercises: NormalizedExercise[];
  meta: CatalogMeta;
} {
  const equipmentSet = new Set<string>();
  const overrideSet = new Set<string>();
  const levelSet = new Set<Level>();
  const categorySet = new Set<string>();
  const forceSet = new Set<string>();
  const mechanicSet = new Set<string>();
  const primarySet = new Set<string>();
  const secondarySet = new Set<string>();

  const exercises: NormalizedExercise[] = rawExercises.map((ex) => {
    const overrideTags = resolveOverrideTags(ex);
    const requiredEquipment: string[] = [];

    if (ex.equipment !== null && ex.equipment.trim() !== "") {
      requiredEquipment.push(ex.equipment);
      equipmentSet.add(ex.equipment);
    }

    for (const tag of overrideTags) {
      if (!requiredEquipment.includes(tag)) {
        requiredEquipment.push(tag);
      }
      overrideSet.add(tag);
    }

    if (isKnownLevel(ex.level)) levelSet.add(ex.level);
    if (ex.category) categorySet.add(ex.category);
    if (ex.force) forceSet.add(ex.force);
    if (ex.mechanic) mechanicSet.add(ex.mechanic);
    for (const m of ex.primaryMuscles) primarySet.add(m);
    for (const m of ex.secondaryMuscles) secondarySet.add(m);

    return {
      ...ex,
      requiredEquipment,
      overrideTags,
      bucket: inferMovementBucket(ex.primaryMuscles, ex.force)
    };
  });

  const levels = Array.from(levelSet).sort((a, b) => LEVEL_ORDER[a] - LEVEL_ORDER[b]);

  return {
    exercises,
    meta: {
      equipmentOptions: Array.from(equipmentSet).sort(),
      overrideEquipmentOptions: Array.from(overrideSet).sort(),
      levels,
      categories: Array.from(categorySet).sort(),
      forces: Array.from(forceSet).sort(),
      mechanics: Array.from(mechanicSet).sort(),
      primaryMuscles: Array.from(primarySet).sort(),
      secondaryMuscles: Array.from(secondarySet).sort()
    }
  };
}
