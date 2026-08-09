import { View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  Badge,
  Body,
  Button,
  Caption,
  Card,
  EmptyState,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useContentText, useLang, useT } from '@/i18n';
import { formatDate } from '@/lib/date';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';

export default function TemplatesScreen() {
  const { db } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const text = useContentText();

  const templates = db.templates ?? [];

  return (
    <Screen>
      <Caption>{t('templates.intro')}</Caption>

      <Button
        label={t('templates.new')}
        onPress={() => router.push({ pathname: '/template/[id]', params: { id: 'new' } })}
      />

      <SectionHeader title={t('templates.list', { n: templates.length })} />

      {templates.length === 0 ? (
        <EmptyState title={t('templates.empty')} hint={t('templates.emptyHint')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {templates.map((template) => {
            const exercises = template.days.reduce((n, d) => n + d.exercises.length, 0);
            const assigned = db.programs.filter((p) => p.templateId === template.id).length;

            return (
              <Card
                key={template.id}
                onPress={() =>
                  router.push({ pathname: '/template/[id]', params: { id: template.id } })
                }
              >
                <Row justify="space-between" align="flex-start" gap={spacing.sm}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body style={font.h3} numberOfLines={2}>
                      {text(template.nameKey, template.name)}
                    </Body>
                    <Caption numberOfLines={2}>{text(template.goalKey, template.goal)}</Caption>
                  </View>
                  {assigned > 0 ? (
                    <Badge
                      label={t('templates.assignButton', { n: assigned })}
                      color={colors.accent}
                    />
                  ) : null}
                </Row>

                <Caption>
                  {t('templates.meta', {
                    weeks: template.weeks,
                    days: template.days.length,
                    exercises,
                  })}
                </Caption>
                <Caption>{formatDate(template.createdAt, lang)}</Caption>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
