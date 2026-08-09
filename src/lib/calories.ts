import type { ExerciseItem, ProgramDay } from '@/types';

/**
 * Rough energy cost of an exercise, from the standard MET model:
 *
 *     kcal = MET × body weight (kg) × hours
 *
 * MET values follow the Compendium of Physical Activities. The figures for
 * resistance work already cover the rest between sets, which is why the
 * duration model below counts rest time too rather than only time under load.
 */
const MET_BY_EXERCISE: Record<string, number> = {
  'ex.squat': 5.0,
  'ex.deadlift': 6.0,
  'ex.bench': 5.0,
  'ex.ohp': 5.0,
  'ex.row': 5.0,
  'ex.lunge': 4.0,
  'ex.pushup': 3.8,
  'ex.pullup': 5.0,
  'ex.plank': 3.3,
  'ex.legRaise': 4.0,
  'ex.jumpRope': 11.0,
  'ex.inclineWalk': 6.0,
  'ex.cycling': 7.0,
  'ex.hipThrust': 5.0,
  'ex.curl': 3.5,
};

/** Anything the coach typed by hand is treated as general resistance work. */
const DEFAULT_MET = 5.0;

const SECONDS_PER_REP = 3;
const REST_SECONDS_BETWEEN_SETS = 60;

/** Minutes the exercise occupies, rest between sets included. */
export function exerciseMinutes(ex: ExerciseItem): number {
  if (ex.durationMin) return ex.sets * ex.durationMin;
  const seconds =
    ex.sets * ex.reps * SECONDS_PER_REP +
    Math.max(0, ex.sets - 1) * REST_SECONDS_BETWEEN_SETS;
  return seconds / 60;
}

export function exerciseMet(ex: ExerciseItem): number {
  return (ex.nameKey && MET_BY_EXERCISE[ex.nameKey]) || DEFAULT_MET;
}

/** Estimated burn for one exercise. Returns null without a body weight. */
export function exerciseCalories(ex: ExerciseItem, bodyWeightKg?: number): number | null {
  if (!bodyWeightKg) return null;
  return Math.round(exerciseMet(ex) * bodyWeightKg * (exerciseMinutes(ex) / 60));
}

export function exercisesCalories(
  exercises: ExerciseItem[],
  bodyWeightKg?: number,
): number | null {
  if (!bodyWeightKg) return null;
  return exercises.reduce((sum, ex) => sum + (exerciseCalories(ex, bodyWeightKg) ?? 0), 0);
}

export function dayCalories(day: ProgramDay, bodyWeightKg?: number): number | null {
  return exercisesCalories(day.exercises, bodyWeightKg);
}

export function exercisesMinutes(exercises: ExerciseItem[]): number {
  return Math.round(exercises.reduce((sum, ex) => sum + exerciseMinutes(ex), 0));
}
