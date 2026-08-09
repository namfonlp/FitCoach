import type { BodyLevel } from '@/lib/body-level';

export type Role = 'coach' | 'member';

export type Gender = 'male' | 'female';

export type User = {
  id: string;
  role: Role;
  email: string;
  name: string;
  nameKey?: string;
  nickname: string;
  nicknameKey?: string;
  avatarIndex: number;
  /** Local URI of a profile picture; falls back to the initial when unset. */
  photoUri?: string;
};

/** Whether the coach still counts this person as a paying/active member. */
export type MemberStatus = 'active' | 'inactive';

export type MemberProfile = {
  userId: string;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  heightCm: number;
  goal: string;
  goalKey?: string;
  /** Membership start date. */
  joinedAt: string; // YYYY-MM-DD
  /** Membership end date; unset means open-ended. */
  expiresAt?: string; // YYYY-MM-DD
  /** Set by the coach. Unset counts as active. */
  status?: MemberStatus;
  phone: string;
  coachNote: string;
  coachNoteKey?: string;

  /**
   * Which readings get a tile on the summary grid. Unset means the default
   * four — weight, body fat, muscle and Body Age.
   */
  dashboardMetrics?: MetricKey[];
  /**
   * What the latest reading is measured against: `'first'` for the very first
   * weigh-in, or the `YYYY-MM-DD` of a specific one.
   */
  compareBaseline?: string;
  /**
   * The build the member is aiming for. Drives the "should be" figure on every
   * summary card. Unset means `'normal'`.
   */
  targetLevel?: BodyLevel;
};

/**
 * One body-composition measurement, matching what a consumer BIA scale reports.
 *
 * Only `weightKg` is required — a member may weigh in on a basic scale. Any
 * field left blank that can be computed from the others is filled in by
 * `deriveMetric` on save, so the stored record is as complete as the inputs
 * allow and the screens never have to recompute.
 */
export type BodyMetric = {
  id: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm, as printed by the scale

  weightKg: number;
  bmi?: number;

  bodyFatPct?: number;
  bodyFatKg?: number;
  fatFreeMassKg?: number;

  skeletalMusclePct?: number;
  skeletalMuscleKg?: number;
  musclePct?: number;
  muscleKg?: number;

  waterPct?: number;
  waterKg?: number;
  proteinPct?: number;

  visceralFat?: number;
  boneMassKg?: number;
  metabolism?: number; // basal metabolic rate, kcal/day
  obesityDegreePct?: number;
  bodyAge?: number;

  /** Local URI of a photo of the scale readout, attached by the member. */
  photoUri?: string;
  note?: string;
};

/**
 * `nameKey` / `noteKey` are set when the item came from the preset library, so
 * the text can follow the app language. Anything typed by hand only has `name`
 * / `note` and is shown exactly as entered.
 */
export type ExerciseItem = {
  id: string;
  name: string;
  nameKey?: string;
  sets: number;
  reps: number;
  weightKg?: number;
  durationMin?: number;
  note?: string;
  noteKey?: string;
};

export type ProgramDay = {
  weekday: number; // 0 = Sunday
  focus: string;
  focusKey?: string;
  exercises: ExerciseItem[];
};

/** The individual plan a coach writes for one member. */
export type Program = {
  id: string;
  memberId: string;
  /** Set when the program was stamped out from a template. */
  templateId?: string;
  name: string;
  nameKey?: string;
  goal: string;
  goalKey?: string;
  startDate: string;
  weeks: number;
  days: ProgramDay[];
  active: boolean;
};

export type AssignmentStatus = 'pending' | 'done' | 'missed';

/** "การบ้าน" — a dated piece of work the coach hands to one member. */
export type Assignment = {
  id: string;
  memberId: string;
  title: string;
  titleKey?: string;
  note?: string;
  noteKey?: string;
  assignedAt: string;
  dueDate: string;
  exercises: ExerciseItem[];
  status: AssignmentStatus;
  completedAt?: string;
  memberFeedback?: string;
  memberFeedbackKey?: string;
  difficulty?: number; // 1-5, filled in by the member on completion
};

export type WorkoutLog = {
  id: string;
  memberId: string;
  date: string;
  type: string;
  typeKey?: string;
  durationMin: number;
  calories?: number;
  intensity: number; // 1-5
  note?: string;
  noteKey?: string;
};

/**
 * A reusable training plan with no member attached. Assigning one stamps out a
 * `Program` for each chosen member, so later edits to the template leave
 * already-assigned members alone.
 */
export type ProgramTemplate = {
  id: string;
  name: string;
  nameKey?: string;
  goal: string;
  goalKey?: string;
  weeks: number;
  days: ProgramDay[];
  createdAt: string; // YYYY-MM-DD
};

export type Database = {
  users: User[];
  profiles: MemberProfile[];
  metrics: BodyMetric[];
  programs: Program[];
  assignments: Assignment[];
  workouts: WorkoutLog[];
  templates: ProgramTemplate[];
};

/** The body-composition fields the progress screens can chart and compare. */
export type MetricKey =
  | 'weightKg'
  | 'bmi'
  | 'bodyFatPct'
  | 'bodyFatKg'
  | 'fatFreeMassKg'
  | 'skeletalMusclePct'
  | 'skeletalMuscleKg'
  | 'musclePct'
  | 'muscleKg'
  | 'waterPct'
  | 'waterKg'
  | 'proteinPct'
  | 'visceralFat'
  | 'boneMassKg'
  | 'metabolism'
  | 'obesityDegreePct'
  | 'bodyAge';
