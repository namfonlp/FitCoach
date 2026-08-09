import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { MemberRow } from '@/components/domain';
import {
  Body,
  Button,
  Caption,
  Card,
  Chip,
  EmptyState,
  Field,
  H2,
  Row,
  Screen,
  SectionHeader,
  Segmented,
} from '@/components/ui';
import { teamSummaries, type MemberSummary } from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { isActiveMember, needsRenewal } from '@/lib/membership';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';

/** Membership group and coaching-attention filter are separate questions. */
type Group = 'all' | 'active' | 'inactive';
type Filter = 'all' | 'attention' | 'membership' | 'inactive' | 'improving';

function inGroup(summary: MemberSummary, group: Group): boolean {
  if (group === 'all') return true;
  const active = isActiveMember(summary.profile);
  return group === 'active' ? active : !active;
}

function matches(summary: MemberSummary, filter: Filter): boolean {
  switch (filter) {
    case 'attention':
      return summary.overdueCount > 0 || summary.compliance.rate < 0.7;
    case 'membership':
      return needsRenewal(summary.profile) || summary.profile?.status === 'inactive';
    case 'inactive':
      return summary.daysSinceActivity === null || summary.daysSinceActivity >= 7;
    case 'improving':
      return Boolean(summary.fatChange?.improved && summary.muscleChange?.improved);
    default:
      return true;
  }
}

export default function TeamScreen() {
  const { db, session } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();
  // Opens on the people the coach is actually working with; lapsed and
  // switched-off members are a deliberate step away.
  const [group, setGroup] = useState<Group>('active');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const summaries = useMemo(() => teamSummaries(db), [db]);

  const filters: Array<{ value: Filter; label: string }> = [
    { value: 'all', label: t('team.filterAll') },
    { value: 'attention', label: t('team.filterAttention') },
    { value: 'membership', label: t('team.filterMembership') },
    { value: 'inactive', label: t('team.filterInactive') },
    { value: 'improving', label: t('team.filterImproving') },
  ];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summaries
      .filter((s) => inGroup(s, group))
      .filter((s) => matches(s, filter))
      .filter(
        (s) =>
          q === '' ||
          s.user.name.toLowerCase().includes(q) ||
          s.user.nickname.toLowerCase().includes(q),
      )
      // Whoever needs the coach most floats to the top.
      .sort((a, b) => {
        if (b.overdueCount !== a.overdueCount) return b.overdueCount - a.overdueCount;
        return (b.daysSinceActivity ?? 999) - (a.daysSinceActivity ?? 999);
      });
  }, [summaries, group, filter, query]);

  const needsAttention = summaries.filter((s) => s.overdueCount > 0).length;
  const dueToday = summaries.reduce((n, s) => n + s.openCount, 0);

  return (
    <Screen>
      <View style={{ gap: spacing.xs }}>
        <Caption>{t('team.greeting')}</Caption>
        <H2>{text(session?.nameKey, session?.name ?? t('common.trainer'))}</H2>
      </View>

      <Row gap={spacing.sm}>
        <Card tone="alt" style={{ flex: 1, gap: 2 }}>
          <Caption>{t('team.totalMembers')}</Caption>
          <Body style={{ ...font.h2, color: colors.text }}>
            {summaries.length} {t('common.people')}
          </Body>
        </Card>
        <Card tone="alt" style={{ flex: 1, gap: 2 }}>
          <Caption>{t('team.openHomework')}</Caption>
          <Body style={{ ...font.h2, color: dueToday > 0 ? colors.yellow : colors.green }}>
            {dueToday} {t('common.tasks')}
          </Body>
        </Card>
        <Card tone="alt" style={{ flex: 1, gap: 2 }}>
          <Caption>{t('team.needsFollowUp')}</Caption>
          <Body style={{ ...font.h2, color: needsAttention > 0 ? colors.red : colors.green }}>
            {needsAttention} {t('common.people')}
          </Body>
        </Card>
      </Row>

      <Button
        label={t('addMember.button')}
        onPress={() => router.push('/add-member')}
      />

      <Segmented<Group>
        value={group}
        onChange={setGroup}
        options={[
          { value: 'all', label: t('team.groupAll') },
          { value: 'active', label: t('team.groupActive') },
          { value: 'inactive', label: t('team.groupInactive') },
        ]}
      />

      <Field
        label={t('team.search')}
        value={query}
        onChangeText={setQuery}
        placeholder={t('team.searchPlaceholder')}
      />

      <Row gap={spacing.sm} wrap>
        {filters.map((f) => (
          <Chip
            key={f.value}
            label={f.label}
            selected={filter === f.value}
            onPress={() => setFilter(f.value)}
          />
        ))}
      </Row>

      <SectionHeader title={t('team.list', { n: visible.length })} />

      {visible.length === 0 ? (
        <EmptyState title={t('team.empty')} hint={t('team.emptyHint')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {visible.map((s) => (
            <MemberRow
              key={s.user.id}
              summary={s}
              onPress={() =>
                router.push({ pathname: '/member/[id]', params: { id: s.user.id } })
              }
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
