import type { TranslationKey } from '@/i18n/th';
import { colors } from '@/theme';
import type { Gender, MetricKey } from '@/types';

/**
 * Five plain-language bands for overall build, from BMI. The cut-offs follow
 * the WHO Asian-Pacific criteria (normal 18.5–22.9, overweight 23–27.4,
 * obese 27.5+), with WHO "severe thinness" at 16 splitting the thin end.
 *
 * These are reference bands for a fitness app, not a clinical assessment.
 */
export type BodyLevel = 'veryThin' | 'thin' | 'normal' | 'overweight' | 'veryOverweight';

export const BODY_LEVELS: BodyLevel[] = [
  'veryThin',
  'thin',
  'normal',
  'overweight',
  'veryOverweight',
];

export const LEVEL_LABEL_KEY: Record<BodyLevel, TranslationKey> = {
  veryThin: 'level.veryThin',
  thin: 'level.thin',
  normal: 'level.normal',
  overweight: 'level.overweight',
  veryOverweight: 'level.veryOverweight',
};

export const LEVEL_COLOR: Record<BodyLevel, string> = {
  veryThin: colors.blue,
  thin: colors.cyan,
  normal: colors.green,
  overweight: colors.orange,
  veryOverweight: colors.red,
};

/** Targets outside the healthy band get a note rather than silent agreement. */
export const LEVEL_IS_HEALTHY: Record<BodyLevel, boolean> = {
  veryThin: false,
  thin: true,
  normal: true,
  overweight: true,
  veryOverweight: false,
};

export function bodyLevelFromBmi(bmi: number): BodyLevel {
  if (bmi < 16) return 'veryThin';
  if (bmi < 18.5) return 'thin';
  if (bmi < 23) return 'normal';
  if (bmi < 27.5) return 'overweight';
  return 'veryOverweight';
}

/**
 * The same five bands read off body fat instead of BMI. Useful as a
 * cross-check: a normal BMI with high body fat is a real pattern that weight
 * alone hides.
 */
export function bodyLevelFromFatPct(fatPct: number, gender?: Gender): BodyLevel {
  const cuts = gender === 'male' ? [10, 14, 20, 25] : [18, 22, 28, 34];
  if (fatPct < cuts[0]) return 'veryThin';
  if (fatPct < cuts[1]) return 'thin';
  if (fatPct < cuts[2]) return 'normal';
  if (fatPct < cuts[3]) return 'overweight';
  return 'veryOverweight';
}

/** Mid-band BMI used to work out what each reading would be at that build. */
const TARGET_BMI: Record<BodyLevel, number> = {
  veryThin: 15.5,
  thin: 17.5,
  normal: 21.0,
  overweight: 25.0,
  veryOverweight: 29.5,
};

/** Mid-band body fat, which differs a lot between men and women. */
const TARGET_FAT: Record<Gender, Record<BodyLevel, number>> = {
  male: { veryThin: 8, thin: 12, normal: 17, overweight: 22.5, veryOverweight: 27.5 },
  female: { veryThin: 16, thin: 20, normal: 25, overweight: 31, veryOverweight: 37 },
};

/** Visceral fat that typically accompanies each build. */
const TARGET_VISCERAL: Record<BodyLevel, number> = {
  veryThin: 2,
  thin: 3,
  normal: 5,
  overweight: 9,
  veryOverweight: 12,
};

export type TargetContext = {
  level: BodyLevel;
  gender?: Gender;
  heightCm?: number;
  /** Real age, used for the Body Age target. */
  age?: number;
};

const round = (n: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

export function targetWeightKg(ctx: TargetContext): number | null {
  if (!ctx.heightCm) return null;
  const h = ctx.heightCm / 100;
  return round(TARGET_BMI[ctx.level] * h * h, 1);
}

export function targetBodyFatPct(ctx: TargetContext): number {
  return TARGET_FAT[ctx.gender ?? 'female'][ctx.level];
}

/**
 * What each reading would look like at the chosen build.
 *
 * Body composition is derived from the target weight and target fat: the
 * lean-mass figures are fixed fractions of fat-free mass, the same ratios a
 * BIA scale reports. Returns null when there is not enough information.
 */
export function targetMetricValue(key: MetricKey, ctx: TargetContext): number | null {
  const weight = targetWeightKg(ctx);
  const fatPct = targetBodyFatPct(ctx);
  const leanPct = 100 - fatPct;

  switch (key) {
    case 'weightKg':
      return weight;
    case 'bmi':
      return TARGET_BMI[ctx.level];
    case 'bodyFatPct':
      return fatPct;
    case 'bodyFatKg':
      return weight === null ? null : round((weight * fatPct) / 100, 1);
    case 'fatFreeMassKg':
      return weight === null ? null : round((weight * leanPct) / 100, 2);

    case 'musclePct':
      return round(leanPct * 0.926, 1);
    case 'muscleKg':
      return weight === null ? null : round((weight * leanPct * 0.926) / 100, 1);
    case 'skeletalMusclePct':
      return round(leanPct * 0.926 * 0.55, 1);
    case 'skeletalMuscleKg':
      return weight === null ? null : round((weight * leanPct * 0.926 * 0.55) / 100, 1);

    case 'waterPct':
      return round(leanPct * 0.733, 1);
    case 'waterKg':
      return weight === null ? null : round((weight * leanPct * 0.733) / 100, 1);
    case 'proteinPct':
      return round(leanPct * 0.194, 1);

    case 'visceralFat':
      return TARGET_VISCERAL[ctx.level];
    case 'boneMassKg': {
      if (weight === null) return null;
      if (ctx.gender === 'male') return weight < 60 ? 2.5 : weight < 75 ? 2.9 : 3.2;
      return weight < 45 ? 2.5 : weight < 60 ? 2.8 : 3.0;
    }
    case 'metabolism': {
      if (weight === null || !ctx.heightCm || !ctx.age || !ctx.gender) return null;
      const base = 10 * weight + 6.25 * ctx.heightCm - 5 * ctx.age;
      return Math.round(ctx.gender === 'male' ? base + 5 : base - 161);
    }
    case 'obesityDegreePct': {
      if (weight === null || !ctx.heightCm) return null;
      const standard = ctx.heightCm - 105;
      return standard > 0 ? round(((weight - standard) / standard) * 100, 1) : null;
    }
    case 'bodyAge':
      // Whatever the build, the goal is a body that reads no older than you are.
      return ctx.age ?? null;
    default:
      return null;
  }
}
