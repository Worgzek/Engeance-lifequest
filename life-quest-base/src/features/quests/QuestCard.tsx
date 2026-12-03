import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AppText } from '@/components/ui/AppText';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { systemQuestTemplate } from '@/domain/catalog/systemQuests';
import { DomainError } from '@/domain/errors';
import { mainQuestProgress, requiredSubquestsOpen, type QuestEntry } from '@/domain/services/questService';
import { templateRecommendsClass } from '@/domain/services/systemQuestService';
import { completeQuest } from '@/game/commands/completeQuest';
import { questTitle } from '@/features/quests/questText';
import { questTypeColor } from '@/features/quests/questTypeColor';
import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

interface QuestCardProps {
  entry: QuestEntry;
  showComplete?: boolean;
}

export function QuestCard({ entry, showComplete = true }: QuestCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const classId = usePlayerStore((state) => state.character?.classId ?? null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { quest, occurrence } = entry;
  const progress = quest.questType === 'main' ? mainQuestProgress(quest, quests) : null;
  const recurring = quest.recurrence !== 'none';
  const done = recurring ? occurrence?.status === 'completed' : quest.status === 'completed';
  const blocked = quest.questType === 'main' && requiredSubquestsOpen(quest, quests);
  const canComplete = showComplete && !done && !quest.archivedAt && quest.status === 'active' && !blocked;
  const experience = occurrence?.experienceReward ?? quest.experienceReward;
  const gold = occurrence?.goldReward ?? quest.goldReward;
  const template = quest.templateId ? systemQuestTemplate(quest.templateId) : null;
  const suggested = template ? templateRecommendsClass(template, classId) : false;
  const title = questTitle(quest, t);

  const finish = () => {
    if (pending) {
      return;
    }
    setPending(true);
    setError(null);
    completeQuest(quest.id)
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        setError(t(`quests.validation.${code}`, { defaultValue: t('quests.validation.generic') }));
      })
      .finally(() => {
        setPending(false);
      });
  };

  return (
    <Panel style={styles.panel}>
      <View style={[styles.accent, { backgroundColor: questTypeColor(quest.questType) }]} />
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          router.push(`/quest/${quest.id}`);
        }}
        style={({ pressed }) => [styles.body, pressed ? styles.bodyPressed : null]}
      >
        <View style={styles.titleRow}>
          <AppText variant="heading" style={styles.title} numberOfLines={3}>
            {title}
          </AppText>
          <Badge label={t(`quests.difficulties.${quest.difficulty}`)} />
        </View>
        <View style={styles.metaRow}>
          <Badge color={questTypeColor(quest.questType)} label={t(`quests.types.${quest.questType}`)} />
          <Badge label={t(`quests.source.${quest.source}`)} />
          {suggested ? <Badge label={t('quests.affinity')} /> : null}
          <AppText variant="caption" style={styles.reward}>
            {t('quests.reward', {
              exp: formatNumber(experience),
              gold: formatNumber(gold),
              goldLabel: t('common.gold'),
            })}
          </AppText>
        </View>
        {quest.dueOn ? <AppText variant="caption">{t('quests.due', { date: quest.dueOn })}</AppText> : null}
        {progress ? (
          <View style={styles.progress}>
            <ProgressBar value={progress.requiredDone} max={Math.max(progress.requiredTotal, 1)} />
            <AppText variant="caption">
              {progress.requiredTotal === 0
                ? t('quests.ready')
                : t('quests.progress', {
                    done: progress.requiredDone,
                    total: progress.requiredTotal,
                  })}
            </AppText>
          </View>
        ) : null}
        {done ? (
          <AppText variant="caption" color={colors.sage}>
            {recurring ? t('quests.periodDone') : t('quests.recorded')}
          </AppText>
        ) : null}
        {blocked ? <AppText variant="caption">{t('quests.blocked')}</AppText> : null}
      </Pressable>
      {canComplete ? (
        <Button
          disabled={pending}
          label={pending ? t('quests.completing') : t('quests.complete')}
          onPress={finish}
        />
      ) : null}
      <InlineFeedback message={error} tone="danger" />
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'relative',
    overflow: 'hidden',
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  body: {
    gap: spacing.sm,
  },
  bodyPressed: {
    opacity: 0.72,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  reward: {
    flexShrink: 1,
  },
  progress: {
    gap: spacing.xs,
  },
});
