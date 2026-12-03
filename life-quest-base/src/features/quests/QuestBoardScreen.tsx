import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DomainError } from '@/domain/errors';
import { rewardForDifficulty } from '@/domain/services/rewardService';
import {
  availableSideTemplates,
  boardSideQuests,
  templateRecommendsClass,
} from '@/domain/services/systemQuestService';
import { QuestCard } from '@/features/quests/QuestCard';
import { acceptSideQuest } from '@/game/commands/acceptSideQuest';
import { assignSystemQuests } from '@/game/commands/assignSystemQuests';
import { formatNumber } from '@/lib/format';
import { usePlayerStore } from '@/stores/playerStore';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

export function QuestBoardScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const classId = usePlayerStore((state) => state.character?.classId ?? null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const available = availableSideTemplates(quests);
  const accepted = boardSideQuests(quests, 'active');
  const completed = boardSideQuests(quests, 'completed');

  useFocusEffect(
    useCallback(() => {
      assignSystemQuests().catch(() => undefined);
    }, []),
  );

  const accept = (templateId: string) => {
    if (pendingId) {
      return;
    }
    setPendingId(templateId);
    setError(null);
    acceptSideQuest(templateId)
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        setError(t(`quests.validation.${code}`, { defaultValue: t('quests.validation.generic') }));
      })
      .finally(() => {
        setPendingId(null);
      });
  };

  return (
    <Screen>
      <ScreenHeader
        eyebrow={t('quests.eyebrow')}
        subtitle={t('quests.board.subtitle')}
        title={t('quests.board.title')}
      />
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
      <SectionHeader title={t('quests.board.available')} />
      {available.length === 0 ? (
        <AppText variant="caption">{t('quests.board.emptyAvailable')}</AppText>
      ) : (
        available.map((template) => {
          const reward = rewardForDifficulty(template.difficulty);
          const suggested = templateRecommendsClass(template, classId);
          return (
            <Panel key={template.id}>
              <View style={styles.titleRow}>
                <AppText variant="heading" style={styles.title}>
                  {t(`quests.catalog.${template.id}.title`)}
                </AppText>
                <Badge label={t(`quests.difficulties.${template.difficulty}`)} />
              </View>
              <AppText variant="body">{t(`quests.catalog.${template.id}.description`)}</AppText>
              <View style={styles.metaRow}>
                <Badge label={t('quests.source.system')} />
                <Badge label={t(`quests.types.side`)} />
                {suggested ? <Badge label={t('quests.affinity')} /> : null}
              </View>
              <AppText variant="caption">
                {t('quests.reward', {
                  exp: formatNumber(reward.experience),
                  gold: formatNumber(reward.gold),
                  goldLabel: t('common.gold'),
                })}
              </AppText>
              <Button
                disabled={pendingId !== null}
                label={pendingId === template.id ? t('quests.board.accepting') : t('quests.board.accept')}
                onPress={() => {
                  accept(template.id);
                }}
              />
            </Panel>
          );
        })
      )}
      <SectionHeader title={t('quests.board.accepted')} />
      {accepted.length === 0 ? (
        <AppText variant="caption">{t('quests.board.emptyAccepted')}</AppText>
      ) : (
        accepted.map((quest) => (
          <QuestCard
            entry={{ quest, occurrence: null }}
            key={quest.id}
          />
        ))
      )}
      <SectionHeader title={t('quests.board.completed')} />
      {completed.length === 0 ? (
        <AppText variant="caption">{t('quests.board.emptyCompleted')}</AppText>
      ) : (
        completed.map((quest) => (
          <QuestCard
            entry={{ quest, occurrence: null }}
            key={quest.id}
            showComplete={false}
          />
        ))
      )}
      <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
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
});
