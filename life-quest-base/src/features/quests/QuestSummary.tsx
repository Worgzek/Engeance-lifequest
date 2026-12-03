import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/Badge';
import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import type { Quest } from '@/domain/types';
import { formatNumber } from '@/lib/format';
import { spacing } from '@/theme';

interface QuestSummaryProps {
  quest: Quest;
}

export function QuestSummary({ quest }: QuestSummaryProps) {
  const { t } = useTranslation();

  return (
    <Panel>
      <View style={styles.titleRow}>
        <AppText variant="heading" style={styles.title}>
          {quest.title}
        </AppText>
        <Badge label={t(`quests.difficulties.${quest.difficulty}`)} />
      </View>
      {quest.description.length > 0 ? (
        <AppText variant="caption">{quest.description}</AppText>
      ) : null}
      <View style={styles.metaRow}>
        <Badge label={t(`quests.categories.${quest.category}`)} />
        <AppText variant="caption" style={styles.reward}>
          {t('quests.reward', {
            exp: formatNumber(quest.experienceReward),
            gold: formatNumber(quest.goldReward),
            goldLabel: t('common.gold'),
          })}
        </AppText>
      </View>
    </Panel>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  reward: {
    flexShrink: 1,
  },
});
