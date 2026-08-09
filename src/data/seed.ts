/**
 * Demo data: one coach and ten members, each with a body-composition history,
 * an active program, homework and workout logs.
 *
 * Everything is generated from a fixed seed and anchored to "today", so the app
 * always opens with a plausible recent history no matter when it is installed.
 * Replace this file (and nothing else) once a real backend exists.
 */
import { th } from '@/i18n/th';
import { addDays, age, todayISO } from '@/lib/date';
import {
  EXERCISE_LIBRARY,
  FOCUS_KEYS,
  HOMEWORK_TITLE_KEYS,
  WORKOUT_TYPE_KEYS,
} from '@/lib/exercise-library';
import { deriveMetric } from '@/lib/metrics';
import type {
  Assignment,
  BodyMetric,
  Database,
  ExerciseItem,
  MemberProfile,
  Program,
  ProgramDay,
  ProgramTemplate,
  User,
  WorkoutLog,
} from '@/types';

/** mulberry32 — small deterministic PRNG so the demo data never shifts. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number, digits = 1) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/**
 * Goal and trainer-note wording is not stored here — it lives in the
 * translation files under `demo.goal.N` / `demo.note.N`, numbered by the
 * member's position in this list, so the sample data reads in either language.
 */
type MemberSeed = {
  name: string;
  nickname: string;
  gender: 'male' | 'female';
  birthDate: string;
  heightCm: number;
  phone: string;
  weeks: number; // how long they have been training
  start: {
    weight: number;
    fat: number;
    muscle: number;
    bodyAge: number;
    visceral: number;
  };
  /** Total change expected across the whole period. */
  drift: {
    weight: number;
    fat: number;
    muscle: number;
    bodyAge: number;
    visceral: number;
  };
};

const MEMBERS: MemberSeed[] = [
  {
    name: 'สมชาย ใจดี', nickname: 'ชาย', gender: 'male',
    birthDate: '1988-03-14', heightCm: 174, phone: '081-234-5678',
    weeks: 26,
    start: { weight: 88.4, fat: 27.8, muscle: 31.2, bodyAge: 46, visceral: 13 },
    drift: { weight: -8.6, fat: -6.9, muscle: 3.4, bodyAge: -9, visceral: -5 },
  },
  {
    name: 'ปวีณา ศรีสุข', nickname: 'ปุ๋ย', gender: 'female',
    birthDate: '1995-07-02', heightCm: 160, phone: '089-112-4477',
    weeks: 24,
    start: { weight: 58.2, fat: 31.4, muscle: 25.1, bodyAge: 33, visceral: 6 },
    drift: { weight: -2.4, fat: -5.6, muscle: 3.8, bodyAge: -6, visceral: -2 },
  },
  {
    name: 'ธนกร วงศ์ทอง', nickname: 'กร', gender: 'male',
    birthDate: '1999-11-23', heightCm: 180, phone: '062-889-1200',
    weeks: 20,
    start: { weight: 62.8, fat: 14.2, muscle: 38.4, bodyAge: 22, visceral: 3 },
    drift: { weight: 6.2, fat: 1.1, muscle: 4.2, bodyAge: 1, visceral: 1 },
  },
  {
    name: 'อารยา พงษ์พันธ์', nickname: 'อาย', gender: 'female',
    birthDate: '1992-01-30', heightCm: 165, phone: '084-556-9931',
    weeks: 18,
    start: { weight: 69.5, fat: 34.9, muscle: 23.8, bodyAge: 41, visceral: 8 },
    drift: { weight: -6.8, fat: -6.2, muscle: 3.1, bodyAge: -8, visceral: -3 },
  },
  {
    name: 'ณัฐพล สุขสวัสดิ์', nickname: 'นัท', gender: 'male',
    birthDate: '1985-09-08', heightCm: 171, phone: '086-330-1145',
    weeks: 22,
    start: { weight: 92.7, fat: 32.6, muscle: 28.9, bodyAge: 54, visceral: 16 },
    drift: { weight: -9.4, fat: -7.8, muscle: 3.6, bodyAge: -11, visceral: -6 },
  },
  {
    name: 'กมลชนก แสงทอง', nickname: 'แนน', gender: 'female',
    birthDate: '2000-05-17', heightCm: 158, phone: '090-774-2018',
    weeks: 12,
    start: { weight: 51.6, fat: 28.2, muscle: 26.4, bodyAge: 28, visceral: 4 },
    drift: { weight: 1.2, fat: -3.4, muscle: 3.2, bodyAge: -4, visceral: -1 },
  },
  {
    name: 'วิชัย รุ่งเรือง', nickname: 'ชัย', gender: 'male',
    birthDate: '1978-12-05', heightCm: 168, phone: '081-909-3366',
    weeks: 26,
    start: { weight: 79.3, fat: 29.7, muscle: 29.5, bodyAge: 58, visceral: 14 },
    drift: { weight: -6.1, fat: -6.4, muscle: 3.3, bodyAge: -12, visceral: -5 },
  },
  {
    name: 'พิมพ์ชนก ทองดี', nickname: 'พิม', gender: 'female',
    birthDate: '1997-04-21', heightCm: 163, phone: '095-221-8890',
    weeks: 16,
    start: { weight: 64.1, fat: 32.8, muscle: 24.6, bodyAge: 36, visceral: 7 },
    drift: { weight: -5.4, fat: -5.9, muscle: 3.4, bodyAge: -7, visceral: -3 },
  },
  {
    name: 'ศุภกร มณีรัตน์', nickname: 'ต้น', gender: 'male',
    birthDate: '1993-08-11', heightCm: 177, phone: '083-445-6612',
    weeks: 26,
    start: { weight: 74.2, fat: 18.4, muscle: 36.1, bodyAge: 26, visceral: 5 },
    drift: { weight: 2.1, fat: -3.2, muscle: 3.6, bodyAge: -3, visceral: -1 },
  },
  {
    name: 'จิราพร เกษมสุข', nickname: 'จิ', gender: 'female',
    birthDate: '1990-10-27', heightCm: 156, phone: '087-668-4402',
    weeks: 14,
    start: { weight: 66.8, fat: 36.2, muscle: 22.9, bodyAge: 45, visceral: 9 },
    drift: { weight: -3.9, fat: -3.8, muscle: 1.9, bodyAge: -4, visceral: -2 },
  },
];

const FEEDBACK_KEYS = [
  'demo.feedback.1',
  'demo.feedback.2',
  'demo.feedback.3',
  'demo.feedback.4',
  'demo.feedback.5',
] as const;

/** Thai text for a key — stored alongside it as the fallback wording. */
function fallback(key: string): string {
  return (th as Record<string, string>)[key] ?? key;
}

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}_${(++idCounter).toString(36)}`;

function pick<T>(rand: () => number, list: T[]): T {
  return list[Math.floor(rand() * list.length)];
}

function makeExercises(rand: () => number, count: number): ExerciseItem[] {
  const pool = [...EXERCISE_LIBRARY];
  const out: ExerciseItem[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const [preset] = pool.splice(Math.floor(rand() * pool.length), 1);
    const { key, noteKey, ...rest } = preset;
    out.push({
      ...rest,
      id: nextId('ex'),
      nameKey: key,
      name: fallback(key),
      noteKey,
      note: noteKey ? fallback(noteKey) : undefined,
    });
  }
  return out;
}

/**
 * A BIA scale derives most of its readings from the same impedance figure, so
 * they move together. Water, total muscle and protein are generated as fixed
 * fractions of lean mass — the ratios are taken from a real readout — and the
 * purely arithmetic fields are left to `deriveMetric`.
 */
function buildMetrics(seed: MemberSeed, memberId: string, rand: () => number): BodyMetric[] {
  const out: BodyMetric[] = [];
  const points = seed.weeks;

  for (let i = 0; i < points; i++) {
    // Progress follows an ease-out curve: fast at first, then it plateaus.
    const t = points === 1 ? 1 : i / (points - 1);
    const eased = 1 - Math.pow(1 - t, 1.7);
    const jitter = (scale: number) => (rand() - 0.5) * scale;

    const date = addDays(todayISO(), -(points - 1 - i) * 7);
    const weightKg = round(seed.start.weight + seed.drift.weight * eased + jitter(0.9));
    const bodyFatPct = round(seed.start.fat + seed.drift.fat * eased + jitter(0.7));
    const lean = 100 - bodyFatPct;

    const base: BodyMetric = {
      id: nextId('bm'),
      memberId,
      date,
      time: `0${6 + Math.floor(rand() * 3)}:${`${Math.floor(rand() * 60)}`.padStart(2, '0')}`,
      weightKg,
      bodyFatPct,
      skeletalMusclePct: round(seed.start.muscle + seed.drift.muscle * eased + jitter(0.5)),
      musclePct: round(lean * 0.926 + jitter(0.6)),
      waterPct: round(lean * 0.733 + jitter(0.5)),
      proteinPct: round(lean * 0.194 + jitter(0.3)),
      bodyAge: Math.round(seed.start.bodyAge + seed.drift.bodyAge * eased + jitter(1.2)),
      visceralFat: Math.max(
        1,
        round(seed.start.visceral + seed.drift.visceral * eased + jitter(0.9)),
      ),
      boneMassKg: round(
        (seed.gender === 'male' ? 2.9 : 2.7) + (weightKg - 60) * 0.008 + jitter(0.04),
        2,
      ),
    };

    out.push(
      deriveMetric(base, {
        gender: seed.gender,
        age: age(seed.birthDate, date),
        heightCm: seed.heightCm,
        weightKg,
      }),
    );
  }
  return out;
}

function buildProgram(
  seed: MemberSeed,
  memberId: string,
  rand: () => number,
  goalKey: string,
): Program {
  const dayCount = 3 + Math.floor(rand() * 2); // 3 or 4 sessions a week
  const weekdayPool = [1, 2, 3, 4, 5, 6, 0];
  const days: ProgramDay[] = [];
  for (let i = 0; i < dayCount; i++) {
    const focusKey = FOCUS_KEYS[i % FOCUS_KEYS.length];
    days.push({
      weekday: weekdayPool[Math.floor((i * weekdayPool.length) / dayCount)],
      focusKey,
      focus: fallback(focusKey),
      exercises: makeExercises(rand, 4 + Math.floor(rand() * 2)),
    });
  }
  return {
    id: nextId('pg'),
    memberId,
    nameKey: 'program.defaultName',
    name: `โปรแกรม ${seed.nickname}`,
    goalKey,
    goal: fallback(goalKey),
    startDate: addDays(todayISO(), -Math.min(seed.weeks, 8) * 7),
    weeks: 8,
    days: days.sort((a, b) => a.weekday - b.weekday),
    active: true,
  };
}

function buildAssignments(seed: MemberSeed, memberId: string, rand: () => number): Assignment[] {
  const out: Assignment[] = [];
  // A trail of past homework, so the compliance figures mean something.
  const pastCount = 6 + Math.floor(rand() * 5);
  for (let i = pastCount; i >= 1; i--) {
    const due = addDays(todayISO(), -i * 3 - Math.floor(rand() * 2));
    const done = rand() > 0.24; // most members finish most of their homework
    const titleKey = pick(rand, HOMEWORK_TITLE_KEYS);
    const withNote = rand() > 0.6;
    const withFeedback = done && rand() > 0.5;
    const feedbackKey = pick(rand, [...FEEDBACK_KEYS]);

    out.push({
      id: nextId('as'),
      memberId,
      titleKey,
      title: fallback(titleKey),
      noteKey: withNote ? 'hw.noteVideo' : undefined,
      note: withNote ? fallback('hw.noteVideo') : undefined,
      assignedAt: addDays(due, -2),
      dueDate: due,
      exercises: makeExercises(rand, 2 + Math.floor(rand() * 2)),
      status: done ? 'done' : 'missed',
      completedAt: done ? due : undefined,
      memberFeedbackKey: withFeedback ? feedbackKey : undefined,
      memberFeedback: withFeedback ? fallback(feedbackKey) : undefined,
      difficulty: done ? 2 + Math.floor(rand() * 4) : undefined,
    });
  }

  // One or two open items, including something due today for most members.
  const openCount = 1 + Math.floor(rand() * 2);
  for (let i = 0; i < openCount; i++) {
    const due = addDays(todayISO(), i === 0 ? 0 : 1 + Math.floor(rand() * 4));
    const titleKey = pick(rand, HOMEWORK_TITLE_KEYS);
    out.push({
      id: nextId('as'),
      memberId,
      titleKey,
      title: fallback(titleKey),
      noteKey: i === 0 ? 'hw.noteWarmup' : undefined,
      note: i === 0 ? fallback('hw.noteWarmup') : undefined,
      assignedAt: addDays(due, -2),
      dueDate: due,
      exercises: makeExercises(rand, 2 + Math.floor(rand() * 2)),
      status: 'pending',
    });
  }
  return out;
}

function buildWorkouts(seed: MemberSeed, memberId: string, rand: () => number): WorkoutLog[] {
  const out: WorkoutLog[] = [];
  const count = 8 + Math.floor(rand() * 8);
  for (let i = 0; i < count; i++) {
    const duration = 25 + Math.floor(rand() * 50);
    const intensity = 1 + Math.floor(rand() * 5);
    const typeKey = pick(rand, WORKOUT_TYPE_KEYS);
    const withNote = rand() > 0.75;
    out.push({
      id: nextId('wl'),
      memberId,
      date: addDays(todayISO(), -Math.floor(rand() * seed.weeks * 7)),
      typeKey,
      type: fallback(typeKey),
      durationMin: duration,
      calories: Math.round(duration * (5 + intensity * 1.6)),
      intensity,
      noteKey: withNote ? 'demo.workoutNote' : undefined,
      note: withNote ? fallback('demo.workoutNote') : undefined,
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Three ready-made plans so the templates tab is not empty on first launch. */
function buildTemplates(): ProgramTemplate[] {
  const specs: Array<{ key: string; weeks: number; focusKeys: string[] }> = [
    { key: 'tplSeed.fatLoss', weeks: 8, focusKeys: ['focus.cardioCore', 'focus.fullBody', 'focus.legGlute'] },
    { key: 'tplSeed.strength', weeks: 12, focusKeys: ['focus.chestShoulder', 'focus.backArm', 'focus.legGlute', 'focus.fullBody'] },
    { key: 'tplSeed.beginner', weeks: 4, focusKeys: ['focus.fullBody', 'focus.recovery'] },
  ];

  return specs.map((spec, i) => {
    const rand = rng(9000 + i * 31);
    const weekdays = [1, 3, 5, 6];
    return {
      id: nextId('tpl'),
      nameKey: `${spec.key}.name`,
      name: fallback(`${spec.key}.name`),
      goalKey: `${spec.key}.goal`,
      goal: fallback(`${spec.key}.goal`),
      weeks: spec.weeks,
      createdAt: todayISO(),
      days: spec.focusKeys.map((focusKey, d) => ({
        weekday: weekdays[d % weekdays.length],
        focusKey,
        focus: fallback(focusKey),
        exercises: makeExercises(rand, 4 + Math.floor(rand() * 2)),
      })),
    };
  });
}

export function buildSeed(): Database {
  idCounter = 0;

  const coach: User = {
    id: 'coach_1',
    role: 'coach',
    email: 'coach@fitcoach.app',
    nameKey: 'demo.coachName',
    name: fallback('demo.coachName'),
    nicknameKey: 'demo.coachNickname',
    nickname: fallback('demo.coachNickname'),
    avatarIndex: 0,
  };

  const users: User[] = [coach];
  const profiles: MemberProfile[] = [];
  const metrics: BodyMetric[] = [];
  const programs: Program[] = [];
  const assignments: Assignment[] = [];
  const workouts: WorkoutLog[] = [];

  MEMBERS.forEach((seed, index) => {
    const memberId = `member_${index + 1}`;
    const rand = rng(1000 + index * 77);

    users.push({
      id: memberId,
      role: 'member',
      email: `member${index + 1}@fitcoach.app`,
      name: seed.name,
      nickname: seed.nickname,
      avatarIndex: index,
    });

    const goalKey = `demo.goal.${index + 1}`;
    const coachNoteKey = `demo.note.${index + 1}`;

    // A spread of membership states so every badge is visible in the demo:
    // most running normally, one close to renewal, one lapsed, one switched off.
    const expiryOffset = [180, 240, 9, 300, 120, 60, -12, 210, 400, 150][index];

    profiles.push({
      userId: memberId,
      gender: seed.gender,
      birthDate: seed.birthDate,
      heightCm: seed.heightCm,
      goalKey,
      goal: fallback(goalKey),
      coachNoteKey,
      coachNote: fallback(coachNoteKey),
      joinedAt: addDays(todayISO(), -seed.weeks * 7),
      expiresAt: addDays(todayISO(), expiryOffset),
      status: index === 5 ? 'inactive' : 'active',
      phone: seed.phone,
    });

    metrics.push(...buildMetrics(seed, memberId, rand));
    programs.push(buildProgram(seed, memberId, rand, goalKey));
    assignments.push(...buildAssignments(seed, memberId, rand));
    workouts.push(...buildWorkouts(seed, memberId, rand));
  });

  return {
    users,
    profiles,
    metrics,
    programs,
    assignments,
    workouts,
    templates: buildTemplates(),
  };
}

/** Shown on the login screen as the default demo password. */
export const DEMO_PASSWORD = '1234';
