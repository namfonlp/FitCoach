/**
 * Throwaway sanity check for the pure data layer (no React, no AsyncStorage).
 * Run with: npx tsx scripts/smoke.ts
 */
import { buildSeed } from '../src/data/seed';
import {
  complianceOf,
  memberUsers,
  metricsOf,
  programOf,
  teamSummaries,
} from '../src/data/selectors';
import { METRICS, metricChange, metricValue } from '../src/lib/metrics';
import { todayISO, daysBetween } from '../src/lib/date';

const db = buildSeed();
const problems: string[] = [];
const check = (ok: boolean, message: string) => {
  if (!ok) problems.push(message);
};

check(memberUsers(db).length === 10, `expected 10 members, got ${memberUsers(db).length}`);
check(db.users.some((u) => u.role === 'coach'), 'no coach in seed');

for (const member of memberUsers(db)) {
  const metrics = metricsOf(db, member.id);
  check(metrics.length >= 12, `${member.nickname}: only ${metrics.length} metrics`);

  const dates = metrics.map((m) => m.date);
  check(
    dates.every((d, i) => i === 0 || d > dates[i - 1]),
    `${member.nickname}: metric dates are not ascending`,
  );
  check(
    daysBetween(todayISO(), dates[dates.length - 1]) === 0,
    `${member.nickname}: latest metric is not today`,
  );

  const inRange = (v: number | undefined, lo: number, hi: number, name: string) =>
    check(v !== undefined && v > lo && v < hi, `${member.nickname}: ${name} = ${v}`);

  for (const m of metrics) {
    inRange(m.weightKg, 30, 200, 'weight');
    inRange(m.bmi, 12, 50, 'bmi');
    inRange(m.bodyFatPct, 3, 60, 'bodyFat%');
    inRange(m.bodyFatKg, 1, 90, 'bodyFatKg');
    inRange(m.fatFreeMassKg, 20, 120, 'fatFreeMass');
    inRange(m.skeletalMusclePct, 10, 60, 'skeletalMuscle%');
    inRange(m.skeletalMuscleKg, 5, 70, 'skeletalMuscleKg');
    inRange(m.musclePct, 40, 95, 'muscle%');
    inRange(m.muscleKg, 15, 120, 'muscleKg');
    inRange(m.waterPct, 30, 75, 'water%');
    inRange(m.waterKg, 10, 90, 'waterKg');
    inRange(m.proteinPct, 8, 25, 'protein%');
    inRange(m.visceralFat, 0.5, 30, 'visceralFat');
    inRange(m.boneMassKg, 1.5, 4.5, 'boneMass');
    inRange(m.metabolism, 700, 3000, 'metabolism');
    inRange(m.obesityDegreePct, -40, 120, 'obesityDegree');
    inRange(m.bodyAge, 10, 90, 'bodyAge');

    // Derived fields must stay consistent with the percentages they came from.
    if (m.bodyFatPct !== undefined && m.bodyFatKg !== undefined) {
      const expected = (m.weightKg * m.bodyFatPct) / 100;
      check(
        Math.abs(m.bodyFatKg - expected) < 0.11,
        `${member.nickname}: bodyFatKg ${m.bodyFatKg} vs ${expected.toFixed(2)}`,
      );
    }
  }

  const program = programOf(db, member.id);
  check(Boolean(program), `${member.nickname}: no program`);
  check((program?.days.length ?? 0) >= 3, `${member.nickname}: fewer than 3 training days`);
  check(
    (program?.days ?? []).every((d) => d.exercises.length >= 4),
    `${member.nickname}: a program day has too few exercises`,
  );

  const compliance = complianceOf(db, member.id);
  check(
    compliance.rate >= 0 && compliance.rate <= 1,
    `${member.nickname}: compliance out of range (${compliance.rate})`,
  );
  check(compliance.pending >= 1, `${member.nickname}: no open homework`);

  const profile = db.profiles.find((p) => p.userId === member.id);
  check(Boolean(profile), `${member.nickname}: no profile`);
  check(Boolean(profile?.expiresAt), `${member.nickname}: no membership expiry`);
  check(
    profile?.status === 'active' || profile?.status === 'inactive',
    `${member.nickname}: bad membership status ${profile?.status}`,
  );
  check(
    !profile?.expiresAt || profile.expiresAt > profile.joinedAt,
    `${member.nickname}: expiry ${profile?.expiresAt} not after start ${profile?.joinedAt}`,
  );
  for (const def of METRICS) {
    const value = metricValue(metrics[metrics.length - 1], def.key, profile?.heightCm);
    check(value !== null && Number.isFinite(value), `${member.nickname}: ${def.key} not computable`);
  }
}

// Every summary the coach screens render must build without throwing.
const summaries = teamSummaries(db);
check(summaries.length === 10, `teamSummaries returned ${summaries.length}`);

// Starter templates should be usable the moment the app opens.
check(db.templates.length >= 3, `only ${db.templates.length} templates`);
for (const template of db.templates) {
  check(Boolean(template.nameKey), `template ${template.id} has no nameKey`);
  check(template.weeks > 0, `template ${template.name}: weeks ${template.weeks}`);
  check(template.days.length >= 2, `template ${template.name}: ${template.days.length} days`);
  check(
    template.days.every((d) => d.exercises.length >= 4),
    `template ${template.name}: a day has too few exercises`,
  );
  check(
    template.days.every((d) => Boolean(d.focusKey)),
    `template ${template.name}: a day has no focusKey`,
  );
}

console.log('members            ', memberUsers(db).length);
console.log('metrics            ', db.metrics.length);
console.log('programs           ', db.programs.length);
console.log('assignments        ', db.assignments.length);
console.log('workout logs       ', db.workouts.length);
console.log('');

for (const s of summaries) {
  const fat = metricChange(s.metrics, 'bodyFatPct', s.profile?.heightCm);
  console.log(
    `${s.user.nickname.padEnd(6)} ` +
      `${s.metrics.length.toString().padStart(2)} ครั้ง  ` +
      `${s.latest?.weightKg.toFixed(1).padStart(5)} กก.  ` +
      `ไขมัน ${fat ? fat.delta.toFixed(1).padStart(5) : '  n/a'}%  ` +
      `การบ้าน ${Math.round(s.compliance.rate * 100).toString().padStart(3)}%  ` +
      `ค้าง ${s.openCount}`,
  );
}

console.log('');
if (problems.length === 0) {
  console.log('PASS — ไม่พบปัญหา');
} else {
  console.log(`FAIL — พบ ${problems.length} ปัญหา`);
  problems.slice(0, 20).forEach((p) => console.log('  -', p));
  process.exitCode = 1;
}
