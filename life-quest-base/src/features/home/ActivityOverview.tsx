import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { AppText } from '@/components/ui/AppText';
import { achievementProgress, occupiedSlotCount, pointsSpent } from '@/domain/services/achievementService';
import {
  activityOverview,
  activitySuggestions,
  upcomingMilestone,
  weekdayKey,
  type ActivitySuggestion,
} from '@/domain/services/activityService';
import { questTitle } from '@/features/quests/questText';
import { formatNumber } from '@/lib/format';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/progressStore';
import { useQuestStore } from '@/stores/questStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

export function ActivityOverview() {
  const { t } = useTranslation();
  const router = useRouter();
  const player = usePlayerStore((state) => state.player);
  const character = usePlayerStore((state) => state.character);
  const quests = useQuestStore((state) => state.quests);
  const occurrences = useQuestStore((state) => state.occurrences);
  const completions = useQuestStore((state) => state.completions);
  const unlocked = useProgressStore((state) => state.unlocked);
  const skills = useSkillStore((state) => state.skills);
  const inventory = useInventoryStore((state) => state.inventory);

  if (!player || !character) {
    return null;
  }

  const now = new Date();
  const overview = activityOverview(quests, occurrences, completions, now);
  const milestone = upcomingMilestone(
    achievementProgress(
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
        today: now,
      },
      unlocked,
    ),
  );
  const suggestions = activitySuggestions(quests, occurrences, now, milestone);
  const [year, month, day] = overview.todayKey.split('-');
  const monthName = t(`activity.months.${MONTHS[Number(month) - 1]}`);

  return (
    <View style={styles.wrap}>
      <View style={styles.columns}>
        <View style={styles.column}>
          <Panel>
            <AppText variant="label">{t('activity.today')}</AppText>
            <AppText variant="heading">
              {t('activity.date', { day: Number(day), month: monthName, year })}
            </AppText>
            <View style={styles.metrics}>
              <Stat
                label={t('activity.dailyQuests')}
                value={t('activity.count', {
                  completed: formatNumber(overview.dailyCompleted),
                  total: formatNumber(overview.dailyTotal),
                })}
              />
              <Stat label={t('activity.expToday')} value={formatNumber(overview.todayExperience)} />
              <Stat label={t('activity.goldToday')} value={formatNumber(overview.todayGold)} />
              <Stat label={t('activity.dailyStreak')} value={formatNumber(overview.dailyStreak)} />
            </View>
            {overview.dailyCompleted < overview.dailyTotal ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  router.push('/quests?filter=today');
                }}
                style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]}
              >
                <AppText variant="label" color={colors.gold}>
                  {t('activity.continueDailies')}
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="caption">{t('activity.dayDone')}</AppText>
            )}
          </Panel>
        </View>
        <View style={styles.column}>
          <Panel>
            <AppText variant="label">{t('activity.thisWeek')}</AppText>
            <View style={styles.week}>
              {overview.week.map((mark) => (
                <View
                  key={mark.dateKey}
                  style={[styles.day, mark.active ? styles.dayActive : styles.dayIdle, mark.isToday ? styles.dayToday : null]}
                >
                  <AppText variant="label" color={mark.active ? colors.ink : colors.muted}>
                    {t(`activity.weekdays.${weekdayKey(mark.dateKey)}`)}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.metrics}>
              <Stat
                label={t('activity.weeklyQuests')}
                value={t('activity.count', {
                  completed: formatNumber(overview.weeklyCompleted),
                  total: formatNumber(overview.weeklyTotal),
                })}
              />
              <Stat label={t('activity.expWeek')} value={formatNumber(overview.weekExperience)} />
              <Stat label={t('activity.goldWeek')} value={formatNumber(overview.weekGold)} />
              <Stat label={t('activity.weeklyStreak')} value={formatNumber(overview.weeklyStreak)} />
            </View>
            {overview.weeklyCompleted < overview.weeklyTotal ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  router.push('/quests?filter=weekly');
                }}
                style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]}
              >
                <AppText variant="label" color={colors.gold}>
                  {t('activity.continueWeeklies')}
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="caption">{t('activity.weekDone')}</AppText>
            )}
          </Panel>
        </View>
      </View>
      {suggestions.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={t('activity.focus')} />
          <Panel>
            {suggestions.map((suggestion) => (
              <SuggestionRow key={suggestion.kind} suggestion={suggestion} />
            ))}
          </Panel>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.muted}>
        {label}
      </AppText>
      <AppText variant="body">{value}</AppText>
    </View>
  );
}

function SuggestionRow({ suggestion }: { suggestion: ActivitySuggestion }) {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const quest = suggestion.questId ? quests.find((item) => item.id === suggestion.questId) : undefined;
  const name = quest ? questTitle(quest, t) : '';
  let label = t('activity.suggestSide');
  if (suggestion.kind === 'daily') {
    label = t('activity.suggestDaily', { name });
  } else if (suggestion.kind === 'main') {
    label = t('activity.suggestMain', { name });
  } else if (suggestion.kind === 'milestone' && suggestion.achievementId) {
    label = t('activity.suggestMilestone', {
      name: t(`achievements.items.${suggestion.achievementId}.title`),
      current: formatNumber(suggestion.current ?? 0),
      target: formatNumber(suggestion.target ?? 0),
    });
  }

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]}
      onPress={() => {
        if ((suggestion.kind === 'daily' || suggestion.kind === 'main') && suggestion.questId) {
          router.push(`/quest/${suggestion.questId}`);
          return;
        }
        if (suggestion.kind === 'side') {
          router.push('/quest/board');
          return;
        }
        router.push('/progress');
      }}
    >
      <AppText color={colors.parchment}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  column: {
    flexGrow: 1,
    flexBasis: 280,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  stat: {
    minWidth: 96,
    gap: 2,
  },
  week: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  day: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  dayIdle: {
    backgroundColor: colors.track,
  },
  dayActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  dayToday: {
    borderColor: colors.goldBright,
  },
  section: {
    gap: spacing.md,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
