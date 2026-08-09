/**
 * The app's only data access point.
 *
 * Right now it is an AsyncStorage-backed copy of the demo seed. Every function
 * is async and returns the whole updated `Database`, which is the same shape a
 * network client would have — so swapping in Supabase/REST later means
 * rewriting this file and nothing above it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { buildSeed } from './seed';
import { age, todayISO } from '@/lib/date';
import { deriveMetric } from '@/lib/metrics';
import { deletePhoto } from '@/lib/photos';
import type {
  Assignment,
  BodyMetric,
  Database,
  Gender,
  MemberProfile,
  MemberStatus,
  Program,
  ProgramTemplate,
  User,
  WorkoutLog,
} from '@/types';

/**
 * Bump the suffix whenever `Database` changes shape. Anything stored under an
 * older key is ignored and the demo data is rebuilt, which beats rendering
 * records that are missing half their fields.
 */
const DB_KEY = 'fitcoach.db.v5';
const SESSION_KEY = 'fitcoach.session.v5';

let cache: Database | null = null;

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

async function persist(db: Database): Promise<Database> {
  cache = db;
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

async function read(): Promise<Database> {
  if (cache) return cache;
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (raw) {
    try {
      cache = JSON.parse(raw) as Database;
      return cache;
    } catch {
      // Corrupt payload — fall through and re-seed rather than crash on launch.
    }
  }
  return persist(buildSeed());
}

/** Applies `mutate` to a fresh copy of the database and saves the result. */
async function update(mutate: (db: Database) => void): Promise<Database> {
  const current = await read();
  const next: Database = {
    users: [...current.users],
    profiles: [...current.profiles],
    metrics: [...current.metrics],
    programs: [...current.programs],
    assignments: [...current.assignments],
    workouts: [...current.workouts],
    templates: [...(current.templates ?? [])],
  };
  mutate(next);
  return persist(next);
}

export const api = {
  async getDatabase(): Promise<Database> {
    return read();
  },

  /** Drops the in-memory copy and reads storage again. */
  async refresh(): Promise<Database> {
    cache = null;
    return read();
  },

  /**
   * Demo auth: the email must exist and the password only has to be non-empty.
   * Swap the body for a real call; the signature stays the same.
   */
  async signIn(email: string, password: string): Promise<User> {
    const db = await read();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    // Codes, not sentences — the data layer has no language. The login screen
    // turns these into wording the member can read.
    if (!user) throw new Error('NO_SUCH_EMAIL');
    if (!password.trim()) throw new Error('PASSWORD_REQUIRED');

    // A member the coach has switched off cannot get in until the coach
    // switches them back on. An expired date does not block sign-in.
    const profile = db.profiles.find((p) => p.userId === user.id);
    if (user.role === 'member' && profile?.status === 'inactive') {
      throw new Error('ACCOUNT_INACTIVE');
    }

    await AsyncStorage.setItem(SESSION_KEY, user.id);
    return user;
  },

  async getSession(): Promise<User | null> {
    const id = await AsyncStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const db = await read();
    return db.users.find((u) => u.id === id) ?? null;
  },

  async signOut(): Promise<void> {
    await AsyncStorage.removeItem(SESSION_KEY);
  },

  // ---- body metrics -------------------------------------------------------

  async addMetric(input: Omit<BodyMetric, 'id'>): Promise<Database> {
    return update((db) => {
      const profile = db.profiles.find((p) => p.userId === input.memberId);
      // Fill in whatever the member left blank but the scale would have shown.
      const record = deriveMetric({ ...input, id: newId('bm') }, {
        gender: profile?.gender,
        age: profile ? age(profile.birthDate, input.date) : undefined,
        heightCm: profile?.heightCm,
        weightKg: input.weightKg,
      });

      // One measurement per day: a re-entry overwrites that day's record.
      const existing = db.metrics.findIndex(
        (m) => m.memberId === input.memberId && m.date === input.date,
      );
      if (existing >= 0) {
        db.metrics[existing] = { ...record, id: db.metrics[existing].id };
      } else {
        db.metrics.push(record);
      }
    });
  },

  /** Used to attach or replace the scale photo on a saved reading. */
  async updateMetric(id: string, patch: Partial<BodyMetric>): Promise<Database> {
    return update((db) => {
      db.metrics = db.metrics.map((m) => (m.id === id ? { ...m, ...patch, id } : m));
    });
  },

  async deleteMetric(id: string): Promise<Database> {
    return update((db) => {
      db.metrics = db.metrics.filter((m) => m.id !== id);
    });
  },

  // ---- workout logs -------------------------------------------------------

  async addWorkout(input: Omit<WorkoutLog, 'id'>): Promise<Database> {
    return update((db) => {
      db.workouts.push({ ...input, id: newId('wl') });
    });
  },

  async deleteWorkout(id: string): Promise<Database> {
    return update((db) => {
      db.workouts = db.workouts.filter((w) => w.id !== id);
    });
  },

  // ---- homework -----------------------------------------------------------

  async createAssignment(input: Omit<Assignment, 'id'>): Promise<Database> {
    return update((db) => {
      db.assignments.push({ ...input, id: newId('as') });
    });
  },

  async updateAssignment(id: string, patch: Partial<Assignment>): Promise<Database> {
    return update((db) => {
      db.assignments = db.assignments.map((a) =>
        a.id === id ? { ...a, ...patch, id: a.id } : a,
      );
    });
  },

  async deleteAssignment(id: string): Promise<Database> {
    return update((db) => {
      db.assignments = db.assignments.filter((a) => a.id !== id);
    });
  },

  // ---- programs -----------------------------------------------------------

  async saveProgram(program: Program): Promise<Database> {
    return update((db) => {
      const index = db.programs.findIndex((p) => p.id === program.id);
      if (index >= 0) db.programs[index] = program;
      else db.programs.push({ ...program, id: program.id || newId('pg') });
    });
  },

  async deleteProgram(id: string): Promise<Database> {
    return update((db) => {
      db.programs = db.programs.filter((p) => p.id !== id);
    });
  },

  // ---- team roster --------------------------------------------------------

  /**
   * Adds a member and their profile in one step. The caller has already
   * checked the email is free — `emailTaken` exists for that.
   */
  async createMember(input: {
    name: string;
    nickname: string;
    email: string;
    photoUri?: string;
    gender: Gender;
    birthDate: string;
    heightCm: number;
    phone: string;
    goal: string;
    coachNote: string;
    status: MemberStatus;
    joinedAt: string;
    expiresAt?: string;
  }): Promise<Database> {
    return update((db) => {
      const memberId = newId('member');
      const memberCount = db.users.filter((u) => u.role === 'member').length;

      db.users.push({
        id: memberId,
        role: 'member',
        email: input.email.trim().toLowerCase(),
        name: input.name.trim(),
        nickname: input.nickname.trim(),
        photoUri: input.photoUri,
        avatarIndex: memberCount,
      });

      db.profiles.push({
        userId: memberId,
        gender: input.gender,
        birthDate: input.birthDate,
        heightCm: input.heightCm,
        goal: input.goal.trim(),
        joinedAt: input.joinedAt,
        expiresAt: input.expiresAt,
        status: input.status,
        phone: input.phone.trim(),
        coachNote: input.coachNote.trim(),
      });
    });
  },

  /** `exceptUserId` lets someone keep their own address while editing. */
  async emailTaken(email: string, exceptUserId?: string): Promise<boolean> {
    const db = await read();
    const wanted = email.trim().toLowerCase();
    return db.users.some((u) => u.id !== exceptUserId && u.email.toLowerCase() === wanted);
  },

  /** Removes a member and everything attached to them, photos included. */
  async removeMember(memberId: string): Promise<Database> {
    const current = await read();
    current.metrics
      .filter((m) => m.memberId === memberId)
      .forEach((m) => deletePhoto(m.photoUri));

    return update((db) => {
      db.users = db.users.filter((u) => u.id !== memberId);
      db.profiles = db.profiles.filter((p) => p.userId !== memberId);
      db.metrics = db.metrics.filter((m) => m.memberId !== memberId);
      db.programs = db.programs.filter((p) => p.memberId !== memberId);
      db.assignments = db.assignments.filter((a) => a.memberId !== memberId);
      db.workouts = db.workouts.filter((w) => w.memberId !== memberId);
    });
  },

  // ---- program templates --------------------------------------------------

  async saveTemplate(template: ProgramTemplate): Promise<Database> {
    return update((db) => {
      const index = db.templates.findIndex((x) => x.id === template.id);
      if (index >= 0) db.templates[index] = template;
      else db.templates.push({ ...template, id: template.id || newId('tpl') });
    });
  },

  async deleteTemplate(id: string): Promise<Database> {
    return update((db) => {
      db.templates = db.templates.filter((x) => x.id !== id);
    });
  },

  /**
   * Stamps a copy of the template onto each member. Copies are deep, and each
   * exercise gets a fresh id, so editing one member's program afterwards never
   * touches the template or anybody else.
   */
  async assignTemplate(templateId: string, memberIds: string[]): Promise<Database> {
    return update((db) => {
      const template = db.templates.find((x) => x.id === templateId);
      if (!template) return;

      memberIds.forEach((memberId) => {
        const program: Program = {
          id: newId('pg'),
          memberId,
          templateId: template.id,
          name: template.name,
          nameKey: template.nameKey,
          goal: template.goal,
          goalKey: template.goalKey,
          weeks: template.weeks,
          startDate: todayISO(),
          days: template.days.map((day) => ({
            ...day,
            exercises: day.exercises.map((ex) => ({ ...ex, id: newId('ex') })),
          })),
          active: true,
        };
        // One active program per member: the new one replaces the old.
        db.programs = db.programs.filter((p) => p.memberId !== memberId);
        db.programs.push(program);
      });
    });
  },

  // ---- profiles -----------------------------------------------------------

  async updateProfile(userId: string, patch: Partial<MemberProfile>): Promise<Database> {
    return update((db) => {
      db.profiles = db.profiles.map((p) =>
        p.userId === userId ? { ...p, ...patch, userId } : p,
      );
    });
  },

  async updateUser(userId: string, patch: Partial<User>): Promise<Database> {
    return update((db) => {
      db.users = db.users.map((u) => (u.id === userId ? { ...u, ...patch, id: userId } : u));
    });
  },

  /** Wipes local changes and rebuilds the demo data. */
  async resetDemoData(): Promise<Database> {
    cache = null;
    await AsyncStorage.removeItem(DB_KEY);
    return persist(buildSeed());
  },
};

export { newId };
