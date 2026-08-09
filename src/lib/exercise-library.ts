import type { TranslationKey } from '@/i18n';
import type { ExerciseItem } from '@/types';

/**
 * Presets carry a translation key rather than a fixed name, so a program built
 * in Thai still reads correctly after switching the app to English. Exercises
 * the coach types by hand keep whatever they typed.
 */
export type ExercisePreset = Omit<ExerciseItem, 'id' | 'name' | 'note'> & {
  key: TranslationKey;
  noteKey?: TranslationKey;
};

export const EXERCISE_LIBRARY: ExercisePreset[] = [
  { key: 'ex.squat', sets: 4, reps: 10, weightKg: 40 },
  { key: 'ex.deadlift', sets: 4, reps: 8, weightKg: 50 },
  { key: 'ex.bench', sets: 4, reps: 10, weightKg: 35 },
  { key: 'ex.ohp', sets: 3, reps: 12, weightKg: 20 },
  { key: 'ex.row', sets: 4, reps: 10, weightKg: 30 },
  { key: 'ex.lunge', sets: 3, reps: 12 },
  { key: 'ex.pushup', sets: 3, reps: 15 },
  { key: 'ex.pullup', sets: 3, reps: 8 },
  { key: 'ex.plank', sets: 3, reps: 1, durationMin: 1, noteKey: 'ex.plankNote' },
  { key: 'ex.legRaise', sets: 3, reps: 12 },
  { key: 'ex.jumpRope', sets: 5, reps: 1, durationMin: 2 },
  { key: 'ex.inclineWalk', sets: 1, reps: 1, durationMin: 30, noteKey: 'ex.inclineNote' },
  { key: 'ex.cycling', sets: 1, reps: 1, durationMin: 25 },
  { key: 'ex.hipThrust', sets: 4, reps: 12, weightKg: 30 },
  { key: 'ex.curl', sets: 3, reps: 12, weightKg: 8 },
];

export const FOCUS_KEYS: TranslationKey[] = [
  'focus.chestShoulder',
  'focus.backArm',
  'focus.legGlute',
  'focus.cardioCore',
  'focus.fullBody',
  'focus.recovery',
];

export const WORKOUT_TYPE_KEYS: TranslationKey[] = [
  'workout.weights',
  'workout.running',
  'workout.cycling',
  'workout.swimming',
  'workout.yoga',
  'workout.hiit',
  'workout.briskWalk',
];

export const HOMEWORK_TITLE_KEYS: TranslationKey[] = [
  'hw.lightCardio',
  'hw.corePlank',
  'hw.inclineWalk',
  'hw.pushupSquat',
  'hw.stretch',
  'hw.jumpRope',
  'hw.legGlute',
];
