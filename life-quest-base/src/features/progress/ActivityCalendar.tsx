import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { AppText } from '@/components/ui/AppText';
import {
  activeDateKeys,
  completionsOnDate,
  monthCells,
  rewardTotals,
} from '@/domain/services/activityService';
import { localDateKey } from '@/domain/services/recurrence';
import { questTitle } from '@/features/quests/questText';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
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

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function ActivityCalendar() {
  const { t } = useTranslation();
  const quests = useQuestStore((state) => state.quests);
  const completions = useQuestStore((state) => state.completions);
  const today = new Date();
  const todayKey = localDateKey(today);
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selected, setSelected] = useState<string | null>(todayKey);
  const cells = monthCells(cursor.year, cursor.month);
  const active = activeDateKeys(completions);
  const monthHasActivity = cells.some((cell) => cell !== null && active.has(cell));
  const selectedInMonth = selected !== null && cells.includes(selected);
  const records = selectedInMonth && selected ? completionsOnDate(completions, selected) : [];
  const totals = rewardTotals(records);
  const atPresent = cursor.year === today.getFullYear() && cursor.month === today.getMonth();

  function shift(direction: -1 | 1) {
    setCursor((current) => {
      const nextMonth = current.month + direction;
      if (nextMonth < 0) {
        return { year: current.year - 1, month: 11 };
      }
      if (nextMonth > 11) {
        return { year: current.year + 1, month: 0 };
      }
      return { year: current.year, month: nextMonth };
    });
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={t('activity.calendar')} />
      <Panel>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('activity.previousMonth')}
            onPress={() => {
              shift(-1);
            }}
            style={({ pressed }) => [styles.nav, pressed ? styles.pressed : null]}
          >
            <Ionicons name="chevron-back" size={18} color={colors.gold} />
          </Pressable>
          <AppText numberOfLines={1} style={styles.month} variant="heading">
            {t('activity.monthTitle', {
              month: t(`activity.months.${MONTHS[cursor.month]}`),
              year: cursor.year,
            })}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('activity.nextMonth')}
            accessibilityState={{ disabled: atPresent }}
            disabled={atPresent}
            onPress={() => {
              shift(1);
            }}
            style={({ pressed }) => [styles.nav, pressed && !atPresent ? styles.pressed : null]}
          >
            <Ionicons name="chevron-forward" size={18} color={atPresent ? colors.faint : colors.gold} />
          </Pressable>
        </View>
        <View style={styles.weekRow}>
          {WEEKDAYS.map((weekday) => (
            <View key={weekday} style={styles.cell}>
              <AppText variant="label" color={colors.muted}>
                {t(`activity.weekdays.${weekday}`)}
              </AppText>
            </View>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7)).map((week, weekIndex) => (
          <View key={weekIndex} style={styles.weekRow}>
            {week.map((cell, index) => {
              if (!cell) {
                return <View key={`pad-${weekIndex}-${index}`} style={styles.cell} />;
              }
              const marked = active.has(cell);
              const isSelected = cell === selected;
              const dayNumber = Number(cell.slice(-2));
              return (
                <Pressable
                  key={cell}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={cell}
                  onPress={() => {
                    setSelected(cell);
                  }}
                  style={({ pressed }) => [
                  styles.cell,
                  styles.day,
                  marked ? styles.dayActive : styles.dayIdle,
                  isSelected ? styles.daySelected : null,
                  pressed ? styles.pressed : null,
                ]}
                >
                  <AppText variant="caption" color={isSelected || marked ? colors.ink : colors.parchmentDim}>
                    {dayNumber}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ))}
        {monthHasActivity ? null : <AppText variant="caption">{t('activity.emptyMonth')}</AppText>}
        {selectedInMonth ? (
          records.length === 0 ? (
            <AppText variant="caption">{t('activity.emptyDay')}</AppText>
          ) : (
            <View style={styles.records}>
              <AppText variant="label">
                {t('activity.dayTotal', {
                  exp: formatNumber(totals.experience),
                  gold: formatNumber(totals.gold),
                })}
              </AppText>
              {records.map((record) => {
                const quest = quests.find((item) => item.id === record.questId);
                return (
                  <View key={record.id} style={styles.record}>
                    <AppText>{quest ? questTitle(quest, t) : t('activity.unknownQuest')}</AppText>
                    <AppText variant="caption" color={colors.gold}>
                      {t('activity.reward', {
                        exp: formatNumber(record.experienceAwarded),
                        gold: formatNumber(record.goldAwarded),
                      })}
                    </AppText>
                  </View>
                );
              })}
            </View>
          )
        ) : (
          <AppText variant="caption">{t('activity.chooseDay')}</AppText>
        )}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nav: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  month: {
    flex: 1,
    textAlign: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  dayIdle: {
    backgroundColor: colors.surfaceMuted,
  },
  dayActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  daySelected: {
    borderColor: colors.goldBright,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.72,
  },
  records: {
    gap: spacing.sm,
  },
  record: {
    gap: 2,
  },
});
