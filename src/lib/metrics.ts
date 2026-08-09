// Type-only imports keep this file free of React and the native modules the
// i18n provider pulls in, so the data layer and the smoke test can use it.
import type { Translate } from '@/i18n';
import type { TranslationKey } from '@/i18n/th';
import { colors } from '@/theme';
import type { BodyMetric, Gender, MetricKey } from '@/types';

/** Status wording mirrors what a BIA scale prints next to each reading. */
export type MetricStatus = 'low' | 'healthy' | 'perfect' | 'high' | 'veryHigh' | 'unknown';

export const STATUS_LABEL_KEY: Record<MetricStatus, TranslationKey> = {
  low: 'metric.status.low',
  healthy: 'metric.status.healthy',
  perfect: 'metric.status.perfect',
  high: 'metric.status.high',
  veryHigh: 'metric.status.veryHigh',
  unknown: 'metric.status.unknown',
};

export const STATUS_COLOR: Record<MetricStatus, string> = {
  low: colors.blue,
  healthy: colors.green,
  perfect: colors.accent,
  high: colors.orange,
  veryHigh: colors.red,
  unknown: colors.textFaint,
};

/** Everything a band needs beyond the reading itself. */
export type MetricContext = {
  gender?: Gender;
  age?: number;
  heightCm?: number;
  weightKg?: number;
};

export type MetricGroup = 'core' | 'muscle' | 'water' | 'other';

export const GROUP_LABEL_KEY: Record<MetricGroup, TranslationKey> = {
  core: 'metric.group.core',
  muscle: 'metric.group.muscle',
  water: 'metric.group.water',
  other: 'metric.group.other',
};

/** Language-independent facts about one reading. */
export type MetricDef = {
  key: MetricKey;
  color: string;
  decimals: number;
  group: MetricGroup;
  /** Which direction counts as improvement; used to colour the deltas. */
  betterWhen: 'lower' | 'higher';
  /** Blank on the entry form means "work it out from the other values". */
  autoFilled?: boolean;
  unitKey?: TranslationKey;
};

/** A `MetricDef` with its wording resolved for the active language. */
export type LocalizedMetric = MetricDef & {
  label: string;
  short: string;
  unit: string;
  hint: string;
};

export const METRICS: MetricDef[] = [
  { key: 'weightKg', color: colors.blue, decimals: 1, group: 'core', betterWhen: 'lower', unitKey: 'common.kg' },
  { key: 'bmi', color: colors.yellow, decimals: 1, group: 'core', betterWhen: 'lower', autoFilled: true },
  { key: 'bodyFatPct', color: colors.orange, decimals: 1, group: 'core', betterWhen: 'lower', unitKey: 'common.percent' },
  { key: 'bodyFatKg', color: colors.coral, decimals: 1, group: 'core', betterWhen: 'lower', unitKey: 'common.kg', autoFilled: true },
  { key: 'fatFreeMassKg', color: colors.mint, decimals: 2, group: 'core', betterWhen: 'higher', unitKey: 'common.kg', autoFilled: true },

  { key: 'skeletalMusclePct', color: colors.green, decimals: 1, group: 'muscle', betterWhen: 'higher', unitKey: 'common.percent' },
  { key: 'skeletalMuscleKg', color: colors.cyan, decimals: 1, group: 'muscle', betterWhen: 'higher', unitKey: 'common.kg', autoFilled: true },
  { key: 'musclePct', color: colors.indigo, decimals: 1, group: 'muscle', betterWhen: 'higher', unitKey: 'common.percent' },
  { key: 'muscleKg', color: colors.steel, decimals: 1, group: 'muscle', betterWhen: 'higher', unitKey: 'common.kg', autoFilled: true },

  { key: 'waterPct', color: colors.cyan, decimals: 1, group: 'water', betterWhen: 'higher', unitKey: 'common.percent' },
  { key: 'waterKg', color: colors.blue, decimals: 1, group: 'water', betterWhen: 'higher', unitKey: 'common.kg', autoFilled: true },
  { key: 'proteinPct', color: colors.lavender, decimals: 1, group: 'water', betterWhen: 'higher', unitKey: 'common.percent' },

  { key: 'visceralFat', color: colors.pink, decimals: 1, group: 'other', betterWhen: 'lower', unitKey: 'common.level' },
  { key: 'boneMassKg', color: colors.sand, decimals: 2, group: 'other', betterWhen: 'higher', unitKey: 'common.kg' },
  { key: 'metabolism', color: colors.gold, decimals: 0, group: 'other', betterWhen: 'higher', unitKey: 'common.kcal' },
  { key: 'obesityDegreePct', color: colors.rose, decimals: 1, group: 'other', betterWhen: 'lower', unitKey: 'common.percent', autoFilled: true },
  { key: 'bodyAge', color: colors.purple, decimals: 0, group: 'other', betterWhen: 'lower', unitKey: 'common.years' },
];

export const METRIC_BY_KEY: Record<MetricKey, MetricDef> = METRICS.reduce(
  (acc, m) => ({ ...acc, [m.key]: m }),
  {} as Record<MetricKey, MetricDef>,
);

export function localizeMetric(def: MetricDef, t: Translate): LocalizedMetric {
  return {
    ...def,
    label: t(`metric.${def.key}.label` as TranslationKey),
    short: t(`metric.${def.key}.short` as TranslationKey),
    hint: t(`metric.${def.key}.hint` as TranslationKey),
    unit: def.unitKey ? t(def.unitKey) : '',
  };
}

export function localizeAll(t: Translate): LocalizedMetric[] {
  return METRICS.map((def) => localizeMetric(def, t));
}

/**
 * The tiles a member sees on the summary grid until they pick their own.
 * Deliberately four: the numbers almost everyone tracks, two rows of two.
 */
export const DEFAULT_DASHBOARD_METRICS: MetricKey[] = [
  'weightKg',
  'bodyFatPct',
  'musclePct',
  'bodyAge',
];

/** The wider set offered where a comparison needs sensible starting picks. */
export const HEADLINE_METRICS: MetricKey[] = [
  'weightKg',
  'bodyFatPct',
  'skeletalMusclePct',
  'bodyAge',
  'visceralFat',
  'bmi',
];

// ---------------------------------------------------------------- derive ----

const round = (n: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/** Weight a person of this height "should" be, Broca's index. */
function standardWeight(heightCm: number): number {
  return heightCm - 105;
}

/** Mifflin-St Jeor basal metabolic rate. */
function predictedBmr(ctx: MetricContext, weightKg: number): number | null {
  if (!ctx.heightCm || !ctx.age || !ctx.gender) return null;
  const base = 10 * weightKg + 6.25 * ctx.heightCm - 5 * ctx.age;
  return ctx.gender === 'male' ? base + 5 : base - 161;
}

/**
 * Fills in every reading that follows arithmetically from the ones supplied.
 * Values the member actually typed are never overwritten.
 */
export function deriveMetric(metric: BodyMetric, ctx: MetricContext): BodyMetric {
  const out: BodyMetric = { ...metric };
  const w = out.weightKg;

  if (out.bmi === undefined && ctx.heightCm) {
    out.bmi = round(w / (ctx.heightCm / 100) ** 2, 1);
  }
  if (out.bodyFatKg === undefined && out.bodyFatPct !== undefined) {
    out.bodyFatKg = round((w * out.bodyFatPct) / 100, 1);
  }
  if (out.fatFreeMassKg === undefined && out.bodyFatKg !== undefined) {
    out.fatFreeMassKg = round(w - out.bodyFatKg, 2);
  }
  if (out.muscleKg === undefined && out.musclePct !== undefined) {
    out.muscleKg = round((w * out.musclePct) / 100, 1);
  }
  if (out.skeletalMuscleKg === undefined && out.skeletalMusclePct !== undefined) {
    out.skeletalMuscleKg = round((w * out.skeletalMusclePct) / 100, 1);
  }
  if (out.waterKg === undefined && out.waterPct !== undefined) {
    out.waterKg = round((w * out.waterPct) / 100, 1);
  }
  if (out.obesityDegreePct === undefined && ctx.heightCm) {
    const std = standardWeight(ctx.heightCm);
    if (std > 0) out.obesityDegreePct = round(((w - std) / std) * 100, 1);
  }
  if (out.metabolism === undefined) {
    const bmr = predictedBmr(ctx, w);
    if (bmr !== null) out.metabolism = Math.round(bmr);
  }
  return out;
}

/**
 * Reads one field. Anything derivable is computed on the fly, so records saved
 * before a field existed still chart correctly.
 */
export function metricValue(
  metric: BodyMetric,
  key: MetricKey,
  heightCm?: number,
): number | null {
  const direct = metric[key];
  if (typeof direct === 'number') return direct;

  const w = metric.weightKg;
  switch (key) {
    case 'bmi':
      return heightCm ? w / (heightCm / 100) ** 2 : null;
    case 'bodyFatKg':
      return metric.bodyFatPct !== undefined ? (w * metric.bodyFatPct) / 100 : null;
    case 'fatFreeMassKg':
      return metric.bodyFatPct !== undefined ? w - (w * metric.bodyFatPct) / 100 : null;
    case 'muscleKg':
      return metric.musclePct !== undefined ? (w * metric.musclePct) / 100 : null;
    case 'skeletalMuscleKg':
      return metric.skeletalMusclePct !== undefined
        ? (w * metric.skeletalMusclePct) / 100
        : null;
    case 'waterKg':
      return metric.waterPct !== undefined ? (w * metric.waterPct) / 100 : null;
    case 'obesityDegreePct': {
      if (!heightCm) return null;
      const std = standardWeight(heightCm);
      return std > 0 ? ((w - std) / std) * 100 : null;
    }
    default:
      return null;
  }
}

export function formatMetric(value: number | null, key: MetricKey): string {
  if (value === null || Number.isNaN(value)) return '—';
  return value.toFixed(METRIC_BY_KEY[key].decimals);
}

// ----------------------------------------------------------- status bands ---

/**
 * Reference ranges behind the status chips.
 *
 * These follow published consumer-scale and ACE body-composition bands. They
 * are a general guide, not a diagnosis, and a given scale brand may draw its
 * own lines slightly differently.
 */
function band(value: number, cuts: number[], labels: MetricStatus[]): MetricStatus {
  for (let i = 0; i < cuts.length; i++) {
    if (value < cuts[i]) return labels[i];
  }
  return labels[labels.length - 1];
}

export function metricStatus(
  key: MetricKey,
  value: number | null,
  ctx: MetricContext,
): MetricStatus {
  if (value === null || Number.isNaN(value)) return 'unknown';
  const female = ctx.gender !== 'male';

  switch (key) {
    case 'bmi':
      return band(value, [18.5, 23, 25, 30], ['low', 'healthy', 'high', 'high', 'veryHigh']);

    case 'weightKg': {
      // Weight on its own means little; mirror the BMI verdict.
      if (!ctx.heightCm) return 'unknown';
      return metricStatus('bmi', value / (ctx.heightCm / 100) ** 2, ctx);
    }

    case 'bodyFatPct':
      return female
        ? band(value, [14, 25, 32, 38], ['low', 'perfect', 'healthy', 'high', 'veryHigh'])
        : band(value, [6, 18, 25, 30], ['low', 'perfect', 'healthy', 'high', 'veryHigh']);

    case 'bodyFatKg':
      return ctx.weightKg
        ? metricStatus('bodyFatPct', (value / ctx.weightKg) * 100, ctx)
        : 'unknown';

    case 'skeletalMusclePct':
      return female
        ? band(value, [24, 31], ['low', 'healthy', 'perfect'])
        : band(value, [33, 40], ['low', 'healthy', 'perfect']);

    case 'musclePct':
      return female
        ? band(value, [50, 69], ['low', 'healthy', 'perfect'])
        : band(value, [55, 73], ['low', 'healthy', 'perfect']);

    case 'skeletalMuscleKg':
      return ctx.weightKg
        ? metricStatus('skeletalMusclePct', (value / ctx.weightKg) * 100, ctx)
        : 'unknown';

    case 'muscleKg':
      return ctx.weightKg
        ? metricStatus('musclePct', (value / ctx.weightKg) * 100, ctx)
        : 'unknown';

    case 'waterPct':
      return female
        ? band(value, [45, 61], ['low', 'healthy', 'high'])
        : band(value, [55, 66], ['low', 'healthy', 'high']);

    case 'waterKg':
      return ctx.weightKg
        ? metricStatus('waterPct', (value / ctx.weightKg) * 100, ctx)
        : 'unknown';

    case 'proteinPct':
      return band(value, [16, 21], ['low', 'healthy', 'perfect']);

    case 'visceralFat':
      return band(value, [10, 15], ['healthy', 'high', 'veryHigh']);

    case 'boneMassKg': {
      const ref = boneMassReference(ctx);
      if (ref === null) return 'unknown';
      const diff = Math.abs(value - ref);
      if (diff <= 0.15) return 'perfect';
      if (diff <= 0.4) return 'healthy';
      return value < ref ? 'low' : 'high';
    }

    case 'metabolism': {
      if (!ctx.weightKg) return 'unknown';
      const predicted = predictedBmr(ctx, ctx.weightKg);
      if (predicted === null) return 'unknown';
      if (value < predicted) return 'low';
      return value < predicted * 1.05 ? 'healthy' : 'perfect';
    }

    case 'obesityDegreePct':
      return band(value, [-10, 10, 20], ['low', 'healthy', 'high', 'veryHigh']);

    case 'bodyAge': {
      if (!ctx.age) return 'unknown';
      if (value <= ctx.age - 5) return 'perfect';
      if (value <= ctx.age) return 'healthy';
      return 'high';
    }

    default:
      return 'unknown';
  }
}

/** Typical bone mass for a person of this sex and weight. */
function boneMassReference(ctx: MetricContext): number | null {
  const w = ctx.weightKg;
  if (!w) return null;
  if (ctx.gender === 'male') {
    if (w < 60) return 2.5;
    if (w < 75) return 2.9;
    return 3.2;
  }
  if (w < 45) return 2.5;
  if (w < 60) return 2.8;
  return 3.0;
}

// --------------------------------------------------------------- changes ----

export type MetricChange = {
  first: number;
  latest: number;
  delta: number;
  /** True when the change moves in the direction the member wants. */
  improved: boolean;
};

export function metricChange(
  metrics: BodyMetric[],
  key: MetricKey,
  heightCm?: number,
): MetricChange | null {
  const values = metrics
    .map((m) => metricValue(m, key, heightCm))
    .filter((v): v is number => v !== null);
  if (values.length < 1) return null;

  const first = values[0];
  const latest = values[values.length - 1];
  const delta = latest - first;
  return {
    first,
    latest,
    delta,
    improved: METRIC_BY_KEY[key].betterWhen === 'lower' ? delta <= 0 : delta >= 0,
  };
}

/** Standard BMI bands, used to label the BMI tile. */
export function bmiCategory(bmi: number): { labelKey: TranslationKey; color: string } {
  if (bmi < 18.5) return { labelKey: 'bmi.under', color: colors.blue };
  if (bmi < 23) return { labelKey: 'bmi.normal', color: colors.green };
  if (bmi < 25) return { labelKey: 'bmi.over', color: colors.yellow };
  if (bmi < 30) return { labelKey: 'bmi.obese1', color: colors.orange };
  return { labelKey: 'bmi.obese2', color: colors.red };
}
