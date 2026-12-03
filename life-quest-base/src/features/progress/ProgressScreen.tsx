import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { ResponsiveColumns } from '@/components/layout/ResponsiveColumns';
import { Metric, Panel, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { RewardHistory } from '@/features/quests/RewardHistory';
import { AppText } from '@/components/ui/AppText';
import { AchievementBoard } from '@/features/progress/AchievementBoard';
import { ActivityCalendar } from '@/features/progress/ActivityCalendar';
import {
  achievementProgress,
  milestoneTotals,
  occupiedSlotCount,
  pointsSpent,
  recentUnlocks,
} from '@/domain/services/achievementService';
import { experienceToAdvance } from '@/domain/services/levelService';
import { formatNumber } from '@/lib/format';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useQuestStore } from '@/stores/questStore';
import { useSkillStore } from '@/stores/skillStore';
import { spacing } from '@/theme';

export function ProgressScreen() {
  const { t } = useTranslation();
  const player = usePlayerStore((state) => state.player);
  const character = usePlayerStore((state) => state.character);
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const completions = useQuestStore((state) => state.completions);
  const unlocked = useProgressStore((state) => state.unlocked);
  const skills = useSkillStore((state) => state.skills);
  const inventory = useInventoryStore((state) => state.inventory);

  if (!player || !character) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('progress.eyebrow')}
          title={t('progress.title')}
          subtitle={t('character.saveNotReady')}
        />
      </Screen>
    );
  }

  const required = experienceToAdvance(character.level);
  const completed =
    quests.filter((quest) => quest.status === 'completed').length +
    occurrences.filter((occurrence) => occurrence.status === 'completed').length;
  const totals = milestoneTotals(unlocked);
  const progress = achievementProgress(
    {
      facts: completions.map((completion) => ({
        questId: completion.questId,
        questType: completion.recordedQuestType,
        category: completion.recordedCategory,
        periodKey: completion.recordedPeriodKey,
      })),
      level: character.level,
      lifetimeGoldEarned: player.lifetimeGoldEarned,
      pointsSpent: pointsSpent(character.stats),
      skillsUnlocked: skills.length,
      ownedItemIds: inventory?.entries.map((entry) => entry.itemId) ?? [],
      equippedSlots: inventory
        ? occupiedSlotCount([
            inventory.equipment.weaponItemId,
            inventory.equipment.armorItemId,
            inventory.equipment.accessoryItemId,
          ])
        : 0,
      today: new Date(),
    },
    unlocked,
  );

  const summary = (
    <Panel>
      <View style={styles.levelRow}>
        <AppText variant="label">{t('progress.level')}</AppText>
        <AppText variant="stat">{character.level}</AppText>
      </View>
      <ProgressBar value={character.experience} max={required} />
      <AppText variant="caption">
        {t('progress.expToNext', {
          current: formatNumber(character.experience),
          required: formatNumber(required),
        })}
      </AppText>
      <View style={styles.metrics}>
        <Metric label={t('progress.quests')} value={formatNumber(completed)} />
        <Metric label={t('progress.goldEarned')} value={formatNumber(player.lifetimeGoldEarned)} />
        <Metric
          label={t('progress.achievements')}
          value={t('progress.count', {
            open: formatNumber(totals.unlockedCount),
            total: formatNumber(totals.totalCount),
          })}
        />
        <Metric label={t('achievements.percentLabel')} value={t('achievements.percent', { percent: formatNumber(totals.percent) })} />
      </View>
    </Panel>
  );

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('progress.eyebrow')}
        title={t('progress.title')}
        subtitle={t('progress.subtitle')}
      />
      <ResponsiveColumns
        aside={
          <View style={styles.section}>
            <SectionHeader title={t('quests.rewardHistory')} />
            {completions.length === 0 ? (
              <AppText variant="caption">{t('quests.empty.completed')}</AppText>
            ) : (
              <RewardHistory completions={completions} occurrences={occurrences} quests={quests} showQuestTitle />
            )}
          </View>
        }
        main={
          <>
            {summary}
            <ActivityCalendar />
            <AchievementBoard progress={progress} unlocked={unlocked} recent={recentUnlocks(unlocked)} />
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  levelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  section: {
    gap: spacing.md,
  },
});
