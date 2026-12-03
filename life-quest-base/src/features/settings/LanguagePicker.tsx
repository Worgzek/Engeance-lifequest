import { Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { setAppLanguage } from '@/i18n';
import type { AppLanguage } from '@/i18n/languages';
import { useSettingsStore } from '@/stores/settingsStore';
import { colors, radius, spacing } from '@/theme';

const OPTIONS: readonly { id: AppLanguage; label: 'settings.english' | 'settings.vietnamese' }[] = [
  { id: 'en', label: 'settings.english' },
  { id: 'vi', label: 'settings.vietnamese' },
];

interface LanguagePickerProps {
  onChanged?: (language: AppLanguage) => void;
}

export function LanguagePicker({ onChanged }: LanguagePickerProps) {
  const { t } = useTranslation();
  const language = useSettingsStore((state) => state.language);
  const [pending, setPending] = useState<AppLanguage | null>(null);
  const [failed, setFailed] = useState(false);

  const choose = (next: AppLanguage) => {
    if (next === language || pending) {
      return;
    }
    setPending(next);
    setFailed(false);
    setAppLanguage(next)
      .then(() => {
        onChanged?.(next);
      })
      .catch(() => {
        setFailed(true);
      })
      .finally(() => {
        setPending(null);
      });
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="label">{t('settings.language')}</AppText>
      <View style={styles.row}>
        {OPTIONS.map((option) => {
          const selected = language === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected, busy: pending === option.id }}
              onPress={() => {
                choose(option.id);
              }}
              style={({ pressed }) => [
                styles.choice,
                selected ? styles.selected : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <AppText variant="heading" color={selected ? colors.ink : colors.parchment}>
                {t(option.label)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {failed ? (
        <AppText variant="caption" color={colors.danger}>
          {t('notifications.saveFailed')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    minHeight: 44,
    minWidth: 140,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    backgroundColor: colors.surfaceMuted,
  },
  selected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  pressed: {
    opacity: 0.72,
  },
});
