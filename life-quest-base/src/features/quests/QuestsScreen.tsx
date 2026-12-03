import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TextField } from '@/components/ui/TextField';
import { AppText } from '@/components/ui/AppText';
import {
  questEntries,
  recentCompletions,
  type QuestEntry,
  type QuestListFilter,
} from '@/domain/services/questService';
import { questLogSections } from '@/domain/services/systemQuestService';
import { QuestCard } from '@/features/quests/QuestCard';
import { StoryBoard } from '@/features/quests/StoryBoard';
import { catalogLabels } from '@/features/quests/questText';
import { assignSystemQuests } from '@/game/commands/assignSystemQuests';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

const FILTERS: readonly QuestListFilter[] = ['all', 'today', 'main', 'side', 'weekly', 'completed'];

export function QuestsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const params = useLocalSearchParams<{ filter?: string | string[] }>();
  const requested = Array.isArray(params.filter) ? params.filter[0] : params.filter;
  const [filter, setFilter] = useState<QuestListFilter>(
    requested && FILTERS.includes(requested as QuestListFilter) ? (requested as QuestListFilter) : 'all',
  );

  useEffect(() => {
    if (requested && FILTERS.includes(requested as QuestListFilter)) {
      setFilter(requested as QuestListFilter);
    }
  }, [requested]);
  const [query, setQuery] = useState('');
  const now = new Date();

  useFocusEffect(
    useCallback(() => {
      assignSystemQuests().catch(() => undefined);
    }, []),
  );

  const labels = catalogLabels(t);
  const entries = questEntries(quests, occurrences, filter, query, now, labels);
  const showDashboard = filter === 'all' && query.trim().length === 0;
  const activeCount = quests.filter((quest) => quest.status === 'active' && !quest.archivedAt).length;

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('quests.eyebrow')}
        title={t('quests.title')}
        subtitle={t('quests.subtitle')}
      />
      <Button
        label={t('quests.create')}
        onPress={() => {
          router.push('/quest/edit');
        }}
      />
      <Button
        label={t('quests.board.open')}
        onPress={() => {
          router.push('/quest/board');
        }}
        tone="secondary"
      />
      <TextField
        label={t('quests.searchLabel')}
        onChangeText={setQuery}
        placeholder={t('quests.searchPlaceholder')}
        value={query}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {FILTERS.map((item) => {
          const selected = item === filter;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setFilter(item);
              }}
              style={({ pressed }) => [
                styles.filter,
                selected ? styles.filterSelected : null,
                pressed ? styles.filterPressed : null,
              ]}
            >
              <AppText
                variant="label"
                color={selected ? colors.ink : colors.gold}
                numberOfLines={2}
                style={styles.filterLabel}
              >
                {t(`quests.filters.${item}`)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {showDashboard ? (
        <Dashboard activeCount={activeCount} now={now} />
      ) : entries.length === 0 ? (
        <Panel>
          <EmptyState
            icon="map-outline"
            message={t('quests.emptyMessage')}
            title={
              query.trim().length > 0 ? t('quests.empty.search') : t(`quests.empty.${filter === 'all' ? 'search' : filter}`)
            }
          />
        </Panel>
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => (
            <QuestCard
              entry={entry}
              key={entry.occurrence?.id ?? entry.quest.id}
              showComplete={filter !== 'completed'}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function Dashboard({ activeCount, now }: { activeCount: number; now: Date }) {
  const { t } = useTranslation();
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const labels = catalogLabels(t);
  const sections = questLogSections(quests, occurrences, now, labels);
  const recent = recentCompletions(quests, occurrences, 5);
  const empty = quests.length === 0;

  if (empty) {
    return (
      <Panel>
        <EmptyState icon="map-outline" message={t('quests.emptyMessage')} title={t('quests.emptyTitle')} />
      </Panel>
    );
  }

  return (
    <View style={styles.list}>
      <SectionHeader aside={formatNumber(activeCount)} title={t('quests.dashboard.summary')} />
      <StoryBoard />
      <QuestSection empty={t('quests.empty.today')} entries={sections.dailies} title={t('quests.dashboard.today')} />
      <QuestSection empty={t('quests.empty.weekly')} entries={sections.weeklies} title={t('quests.dashboard.weekly')} />
      <QuestSection
        empty={t('quests.empty.accepted')}
        entries={sections.acceptedSides}
        title={t('quests.dashboard.accepted')}
      />
      <QuestSection empty={t('quests.empty.custom')} entries={sections.custom} title={t('quests.dashboard.custom')} />
      <SectionHeader title={t('quests.dashboard.recent')} />
      {recent.length === 0 ? (
        <AppText variant="caption">{t('quests.empty.completed')}</AppText>
      ) : (
        recent.map((entry) => (
          <QuestCard
            entry={entry}
            key={entry.occurrence?.id ?? entry.quest.id}
            showComplete={false}
          />
        ))
      )}
    </View>
  );
}

function QuestSection({
  title,
  entries,
  empty,
}: {
  title: string;
  entries: QuestEntry[];
  empty: string;
}) {
  return (
    <>
      <SectionHeader title={title} />
      {entries.length === 0 ? (
        <AppText variant="caption">{empty}</AppText>
      ) : (
        entries.map((entry) => <QuestCard entry={entry} key={entry.quest.id} />)
      )}
    </>
  );
}

const styles = StyleSheet.create({
  filters: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  filter: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.lineStrong,
    maxWidth: 160,
  },
  filterSelected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  filterPressed: {
    opacity: 0.72,
  },
  filterLabel: {
    textAlign: 'center',
    flexShrink: 1,
  },
  list: {
    gap: spacing.md,
  },
});
