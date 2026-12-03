import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { systemQuestTemplate } from '@/domain/catalog/systemQuests';
import { DomainError } from '@/domain/errors';
import { currentPeriodKey } from '@/domain/services/recurrence';
import {
  canDeleteQuest,
  childQuests,
  mainQuestProgress,
  requiredSubquestsOpen,
} from '@/domain/services/questService';
import { templateRecommendsClass } from '@/domain/services/systemQuestService';
import { RewardHistory } from '@/features/quests/RewardHistory';
import { questDescription, questTitle } from '@/features/quests/questText';
import { usePlayerStore } from '@/stores/playerStore';
import { archiveQuest } from '@/game/commands/archiveQuest';
import { completeQuest } from '@/game/commands/completeQuest';
import { deleteQuest } from '@/game/commands/deleteQuest';
import { questTypeColor } from '@/features/quests/questTypeColor';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

export function QuestDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const questId = typeof params.id === 'string' ? params.id : '';
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const completions = useQuestStore((state) => state.completions);
  const classId = usePlayerStore((state) => state.character?.classId ?? null);
  const quest = quests.find((item) => item.id === questId) ?? null;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null);

  if (!quest) {
    return (
      <Screen width="form">
        <ScreenHeader eyebrow={t('quests.eyebrow')} title={t('quests.title')} />
        <Panel>
          <EmptyState icon="map-outline" message={t('quests.validation.not_found')} title={t('quests.emptyTitle')} />
        </Panel>
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </Screen>
    );
  }

  const parent = quest.parentQuestId
    ? (quests.find((item) => item.id === quest.parentQuestId) ?? null)
    : null;
  const children = childQuests(quest.id, quests);
  const progress = quest.questType === 'main' ? mainQuestProgress(quest, quests) : null;
  const occurrence =
    quest.recurrence === 'none'
      ? null
      :         (occurrences.find(
          (item) =>
            item.questId === quest.id && item.periodKey === currentPeriodKey(quest.recurrence, new Date()),
        ) ?? null);
  const completedOccurrences = occurrences.filter(
    (item) => item.questId === quest.id && item.status === 'completed',
  ).length;
  const done = quest.recurrence === 'none' ? quest.status === 'completed' : occurrence?.status === 'completed';
  const blocked = requiredSubquestsOpen(quest, quests);
  const system = quest.source === 'system';
  const template = quest.templateId ? systemQuestTemplate(quest.templateId) : null;
  const suggested = template ? templateRecommendsClass(template, classId) : false;
  const title = questTitle(quest, t);
  const description = questDescription(quest, t);
  const canComplete = !done && !quest.archivedAt && quest.status === 'active' && !blocked;
  const canEdit = !system && quest.status === 'active' && !quest.archivedAt;
  const canArchive = canEdit;
  const canRemove = canDeleteQuest(
    quest,
    quests,
    quest.status === 'completed' ? 1 : completedOccurrences,
  );
  const experience = occurrence?.experienceReward ?? quest.experienceReward;
  const gold = occurrence?.goldReward ?? quest.goldReward;

  const run = (action: () => Promise<unknown>) => {
    if (pending) {
      return;
    }
    setPending(true);
    setError(null);
    action()
      .then(() => {
        setConfirm(null);
      })
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        setError(t(`quests.validation.${code}`, { defaultValue: t('quests.validation.generic') }));
      })
      .finally(() => {
        setPending(false);
      });
  };

  const summary = (
    <Panel>
      <View style={styles.titleRow}>
        <AppText variant="title" style={styles.title}>
          {title}
        </AppText>
        <Badge color={questTypeColor(quest.questType)} label={t(`quests.types.${quest.questType}`)} />
      </View>
      {description.length > 0 ? <AppText variant="body">{description}</AppText> : null}
      <View style={styles.metaRow}>
        <Badge label={t(`quests.difficulties.${quest.difficulty}`)} />
        <Badge label={t(`quests.categories.${quest.category}`)} />
        <Badge label={t(`quests.source.${quest.source}`)} />
        {suggested ? <Badge label={t('quests.affinity')} /> : null}
        <Badge
          label={
            quest.archivedAt
              ? t('quests.statuses.archived')
              : t(`quests.statuses.${quest.status}`)
          }
        />
      </View>
      <AppText variant="caption">
        {t('quests.reward', {
          exp: formatNumber(experience),
          gold: formatNumber(gold),
          goldLabel: t('common.gold'),
        })}
      </AppText>
      <AppText variant="caption">{quest.dueOn ? t('quests.due', { date: quest.dueOn }) : t('quests.noDue')}</AppText>
      <AppText variant="caption">{t(`quests.recurrence.${quest.recurrence}`)}</AppText>
      {quest.recurrence === 'weekly' && occurrence ? (
        <AppText variant="caption">
          {t('quests.weekOf', { date: occurrence.periodKey.replace('week:', '') })}
        </AppText>
      ) : null}
      {parent ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            router.push(`/quest/${parent.id}`);
          }}
        >
          <AppText variant="caption" color={colors.gold}>
            {t('quests.parent', { title: questTitle(parent, t) })}
          </AppText>
        </Pressable>
      ) : null}
      {quest.parentQuestId ? (
        <AppText variant="caption">{quest.required ? t('quests.required') : t('quests.optional')}</AppText>
      ) : null}
      {progress ? (
        <View style={styles.progress}>
          <ProgressBar value={progress.requiredDone} max={Math.max(progress.requiredTotal, 1)} />
          <AppText variant="caption">
            {progress.requiredTotal === 0
              ? t('quests.ready')
              : t('quests.progress', { done: progress.requiredDone, total: progress.requiredTotal })}
          </AppText>
        </View>
      ) : null}
      {done ? (
        <AppText variant="caption" color={colors.sage}>
          {quest.recurrence === 'none' ? t('quests.recorded') : t('quests.periodDone')}
        </AppText>
      ) : null}
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </Panel>
  );

  const actions = (
    <View style={styles.actions}>
      {canComplete ? (
        <Button
          disabled={pending}
          label={pending ? t('quests.completing') : t('quests.complete')}
          onPress={() => {
            run(() => completeQuest(quest.id));
          }}
        />
      ) : null}
      {blocked ? <AppText variant="caption">{t('quests.blocked')}</AppText> : null}
      {canEdit ? (
        <Button
          label={t('quests.edit')}
          onPress={() => {
            router.push(`/quest/edit?id=${quest.id}`);
          }}
          tone="secondary"
        />
      ) : null}
      {canArchive ? (
        <Button
          label={t('quests.archive')}
          onPress={() => {
            setConfirm('archive');
          }}
          tone="secondary"
        />
      ) : null}
      {canRemove ? (
        <Button
          label={t('quests.delete')}
          onPress={() => {
            setConfirm('delete');
          }}
          tone="secondary"
        />
      ) : null}
      <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      {confirm ? (
        <Panel>
          <AppText variant="heading">
            {confirm === 'archive' ? t('quests.confirm.archiveTitle') : t('quests.confirm.deleteTitle')}
          </AppText>
          <AppText variant="caption">
            {confirm === 'archive' ? t('quests.confirm.archiveBody') : t('quests.confirm.deleteBody')}
          </AppText>
          <Button
            disabled={pending}
            label={t('quests.confirm.confirm')}
            onPress={() => {
              run(async () => {
                if (confirm === 'archive') {
                  await archiveQuest(quest.id);
                  return;
                }
                await deleteQuest(quest.id);
                router.back();
              });
            }}
          />
          <Button
            label={t('quests.confirm.cancel')}
            onPress={() => {
              setConfirm(null);
            }}
            tone="secondary"
          />
        </Panel>
      ) : null}
    </View>
  );

  const questCompletions = completions.filter((completion) => completion.questId === quest.id);
  const history =
    questCompletions.length === 0 ? null : (
      <View style={styles.subs}>
        <AppText variant="label">{t('quests.rewardHistory')}</AppText>
        <RewardHistory completions={questCompletions} occurrences={occurrences} quests={quests} />
      </View>
    );

  const subs =
    quest.questType === 'main' ? (
      <View style={styles.subs}>
        <AppText variant="label">{t('quests.subs')}</AppText>
        {children.length === 0 ? (
          <AppText variant="caption">{t('quests.ready')}</AppText>
        ) : (
          children.map((child) => (
            <Pressable
              key={child.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/quest/${child.id}`);
              }}
              style={styles.child}
            >
              <AppText variant="heading" style={styles.title}>
                {questTitle(child, t)}
              </AppText>
              <AppText variant="caption" color={child.status === 'completed' ? colors.sage : colors.parchmentDim}>
                {child.required ? t('quests.required') : t('quests.optional')}
                {' · '}
                {t(`quests.statuses.${child.status}`)}
              </AppText>
            </Pressable>
          ))
        )}
      </View>
    ) : null;

  return (
    <Screen>
      <ScreenHeader eyebrow={t('quests.eyebrow')} title={t('quests.title')} subtitle={title} />
      <ResponsiveColumns
        aside={
          <>
            {actions}
            {subs}
          </>
        }
        main={
          <>
            {summary}
            {history}
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  progress: {
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
  subs: {
    gap: spacing.sm,
  },
  child: {
    minHeight: 44,
    justifyContent: 'center',
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.sm,
  },
});
