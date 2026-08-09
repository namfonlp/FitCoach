import { View } from 'react-native';

import { Badge, Body, Caption, Card, Chip, Divider, Row } from '@/components/ui';
import { useT } from '@/i18n';
import {
  BODY_LEVELS,
  LEVEL_COLOR,
  LEVEL_IS_HEALTHY,
  LEVEL_LABEL_KEY,
  bodyLevelFromBmi,
  targetWeightKg,
  type BodyLevel,
  type TargetContext,
} from '@/lib/body-level';
import { colors, font, spacing } from '@/theme';

/**
 * Where the member stands today and where they are heading. The current band
 * comes from BMI; body fat is shown alongside because the two can disagree —
 * a normal BMI with high body fat is worth saying out loud.
 */
export function BodyStatusCard({
  bmi,
  bodyFatPct,
  fatLevel,
  weightKg,
  heightCm,
  target,
  targetContext,
  onChangeTarget,
}: {
  bmi: number | null;
  bodyFatPct?: number;
  /** Band the body-fat figure falls into, or undefined when unknown. */
  fatLevel?: BodyLevel;
  weightKg?: number;
  heightCm?: number;
  target: BodyLevel;
  targetContext: TargetContext;
  /** Omit to render the card read-only, as the coach sees it. */
  onChangeTarget?: (level: BodyLevel) => void;
}) {
  const t = useT();

  if (bmi === null || !weightKg || !heightCm) {
    return (
      <Card>
        <Body dim>{t('level.noData')}</Body>
        <Caption>{t('level.noDataHint')}</Caption>
      </Card>
    );
  }

  const current = bodyLevelFromBmi(bmi);
  const goalWeight = targetWeightKg({ ...targetContext, level: target });
  const gap = goalWeight === null ? null : goalWeight - weightKg;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Caption>{t('level.current')}</Caption>
        <Row gap={spacing.sm} align="baseline">
          <Body style={{ fontSize: 26, fontWeight: '800', color: LEVEL_COLOR[current] }}>
            {t(LEVEL_LABEL_KEY[current])}
          </Body>
        </Row>
        <Caption>
          {t('level.basis', {
            bmi: bmi.toFixed(1),
            weight: weightKg.toFixed(1),
            height: heightCm,
          })}
        </Caption>
        {bodyFatPct !== undefined && fatLevel ? (
          <Caption style={{ color: fatLevel === current ? colors.textFaint : colors.orange }}>
            {fatLevel === current
              ? t('level.fatAgrees', {
                  fat: bodyFatPct.toFixed(1),
                  status: t(LEVEL_LABEL_KEY[fatLevel]),
                })
              : t('level.fatDiffers', {
                  fat: bodyFatPct.toFixed(1),
                  status: t(LEVEL_LABEL_KEY[fatLevel]),
                })}
          </Caption>
        ) : null}
      </View>

      <Divider />

      <View style={{ gap: spacing.sm }}>
        <Body dim style={font.label}>
          {t('level.targetSection')}
        </Body>
        {onChangeTarget ? (
          <>
            <Caption>{t('level.targetHint')}</Caption>
            <Row gap={spacing.sm} wrap>
              {BODY_LEVELS.map((level) => (
                <Chip
                  key={level}
                  label={t(LEVEL_LABEL_KEY[level])}
                  color={LEVEL_COLOR[level]}
                  selected={target === level}
                  onPress={() => onChangeTarget(level)}
                />
              ))}
            </Row>
          </>
        ) : (
          <Badge label={t(LEVEL_LABEL_KEY[target])} color={LEVEL_COLOR[target]} />
        )}

        {goalWeight !== null ? (
          <Row justify="space-between">
            <Caption>{t('level.targetWeight', { weight: goalWeight.toFixed(1) })}</Caption>
            {gap !== null ? (
              <Body
                style={{
                  ...font.label,
                  color: Math.abs(gap) < 0.5 ? colors.green : colors.accent,
                }}
              >
                {Math.abs(gap) < 0.5
                  ? t('level.reached')
                  : t('level.toGo', {
                      n: Math.abs(gap).toFixed(1),
                      direction: t(gap < 0 ? 'level.directionLose' : 'level.directionGain'),
                    })}
              </Body>
            ) : null}
          </Row>
        ) : null}

        {!LEVEL_IS_HEALTHY[target] ? (
          <Caption style={{ color: colors.orange }}>{t('level.targetCaution')}</Caption>
        ) : null}
      </View>

      <Caption>{t('level.disclaimer')}</Caption>
    </Card>
  );
}
