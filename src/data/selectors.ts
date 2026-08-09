/**
 * Read-only views over the `Database`. Screens call these instead of poking at
 * the raw arrays, so the shape of storage can change without touching the UI.
 */
import { age, daysBetween, todayISO } from '@/lib/date';
import { metricChange, type MetricChange, type MetricContext } from '@/lib/metrics';
import type {
  Assignment,
  BodyMetric,
  Database,
  MemberProfile,
  Program,
  User,
  WorkoutLog,
} from '@/types';

const byDateAsc = (a: { date: string }, b: { date: string }) => (a.date < b.date ? -1 : 1);
const byDateDesc = (a: { date: string }, b: { date: string }) => (a.date < b.date ? 1 : -1);

export function memberUsers(db: Database): User[] {
  return db.users.filter((u) => u.role === 'member');
}

export function userById(db: Database, id: string): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function profileOf(db: Database, memberId: string): MemberProfile | undefined {
  return db.profiles.find((p) => p.userId === memberId);
}

/** Oldest first — charts and "change since start" both read it in this order. */
export function metricsOf(db: Database, memberId: string): BodyMetric[] {
  return db.metrics.filter((m) => m.memberId === memberId).sort(byDateAsc);
}

export function latestMetricOf(db: Database, memberId: string): BodyMetric | undefined {
  const list = metricsOf(db, memberId);
  return list[list.length - 1];
}

/**
 * Everything the reference bands need about a member. Pass the reading being
 * judged so age and weight are the ones from that day, not today's.
 */
export function metricContextOf(
  db: Database,
  memberId: string,
  metric?: BodyMetric,
): MetricContext {
  const profile = profileOf(db, memberId);
  return {
    gender: profile?.gender,
    age: profile ? age(profile.birthDate, metric?.date) : undefined,
    heightCm: profile?.heightCm,
    weightKg: metric?.weightKg,
  };
}

export function assignmentsOf(db: Database, memberId: string): Assignment[] {
  return db.assignments
    .filter((a) => a.memberId === memberId)
    .sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1));
}

/** Homework still waiting to be done, nearest deadline first. */
export function openAssignmentsOf(db: Database, memberId: string): Assignment[] {
  return db.assignments
    .filter((a) => a.memberId === memberId && a.status === 'pending')
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
}

export function assignmentById(db: Database, id: string): Assignment | undefined {
  return db.assignments.find((a) => a.id === id);
}

/** Pending homework whose deadline has already passed. */
export function isOverdue(assignment: Assignment): boolean {
  return assignment.status === 'pending' && daysBetween(todayISO(), assignment.dueDate) < 0;
}

export function programOf(db: Database, memberId: string): Program | undefined {
  return (
    db.programs.find((p) => p.memberId === memberId && p.active) ??
    db.programs.find((p) => p.memberId === memberId)
  );
}

export function workoutsOf(db: Database, memberId: string): WorkoutLog[] {
  return db.workouts.filter((w) => w.memberId === memberId).sort(byDateDesc);
}

export type Compliance = {
  done: number;
  missed: number;
  pending: number;
  /** Share of finished homework among items that already have a verdict, 0-1. */
  rate: number;
};

export function complianceOf(db: Database, memberId: string): Compliance {
  const list = assignmentsOf(db, memberId);
  const done = list.filter((a) => a.status === 'done').length;
  const missed = list.filter((a) => a.status === 'missed' || isOverdue(a)).length;
  const pending = list.filter((a) => a.status === 'pending' && !isOverdue(a)).length;
  const resolved = done + missed;
  return { done, missed, pending, rate: resolved === 0 ? 1 : done / resolved };
}

/** Most recent sign of life: a workout log, a finished homework or a weigh-in. */
export function lastActivityOf(db: Database, memberId: string): string | undefined {
  const dates: string[] = [
    ...workoutsOf(db, memberId).map((w) => w.date),
    ...assignmentsOf(db, memberId)
      .filter((a) => a.completedAt)
      .map((a) => a.completedAt as string),
    ...metricsOf(db, memberId).map((m) => m.date),
  ];
  if (dates.length === 0) return undefined;
  return dates.sort()[dates.length - 1];
}

export type MemberSummary = {
  user: User;
  profile?: MemberProfile;
  latest?: BodyMetric;
  metrics: BodyMetric[];
  weightChange: MetricChange | null;
  fatChange: MetricChange | null;
  muscleChange: MetricChange | null;
  compliance: Compliance;
  openCount: number;
  overdueCount: number;
  lastActivity?: string;
  /** Days since the last activity; `null` when there has never been one. */
  daysSinceActivity: number | null;
};

export function memberSummary(db: Database, memberId: string): MemberSummary | null {
  const user = userById(db, memberId);
  if (!user) return null;

  const profile = profileOf(db, memberId);
  const metrics = metricsOf(db, memberId);
  const open = openAssignmentsOf(db, memberId);
  const lastActivity = lastActivityOf(db, memberId);

  return {
    user,
    profile,
    metrics,
    latest: metrics[metrics.length - 1],
    weightChange: metricChange(metrics, 'weightKg', profile?.heightCm),
    fatChange: metricChange(metrics, 'bodyFatPct', profile?.heightCm),
    muscleChange: metricChange(metrics, 'skeletalMusclePct', profile?.heightCm),
    compliance: complianceOf(db, memberId),
    openCount: open.length,
    overdueCount: open.filter(isOverdue).length,
    lastActivity,
    daysSinceActivity: lastActivity ? -daysBetween(todayISO(), lastActivity) : null,
  };
}

export function teamSummaries(db: Database): MemberSummary[] {
  return memberUsers(db)
    .map((u) => memberSummary(db, u.id))
    .filter((s): s is MemberSummary => s !== null);
}

/** Homework across the whole team that is open or already late. */
export function teamOpenAssignments(db: Database): Array<{ assignment: Assignment; user: User }> {
  return db.assignments
    .filter((a) => a.status === 'pending')
    .map((a) => ({ assignment: a, user: userById(db, a.memberId) }))
    .filter((x): x is { assignment: Assignment; user: User } => Boolean(x.user))
    .sort((a, b) => (a.assignment.dueDate < b.assignment.dueDate ? -1 : 1));
}
