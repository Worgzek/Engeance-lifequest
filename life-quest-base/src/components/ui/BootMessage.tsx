import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '@/theme';

interface BootMessageProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function BootMessage({
  title,
  message,
  retryLabel,
  onRetry,
  secondaryLabel,
  onSecondary,
}: BootMessageProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>LIFEQUEST</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        {onRetry ? (
          <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
            <Text style={styles.retryLabel}>{retryLabel}</Text>
          </Pressable>
        ) : null}
        {onSecondary ? (
          <Pressable accessibilityRole="button" onPress={onSecondary} style={styles.secondary}>
            <Text style={styles.secondaryLabel}>{secondaryLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    maxWidth: 420,
  },
  eyebrow: {
    fontFamily: fonts.label,
    color: colors.gold,
    letterSpacing: 0.8,
    fontSize: 12,
  },
  title: {
    fontFamily: fonts.title,
    color: colors.ivory,
    fontSize: 28,
    lineHeight: 34,
  },
  message: {
    fontFamily: fonts.body,
    color: colors.parchmentDim,
    fontSize: 16,
    lineHeight: 22,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  retry: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.goldDeep,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  retryLabel: {
    fontFamily: fonts.label,
    color: colors.gold,
    letterSpacing: 0.6,
    fontSize: 13,
  },
  secondary: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  secondaryLabel: {
    fontFamily: fonts.label,
    color: colors.parchmentDim,
    letterSpacing: 0.6,
    fontSize: 13,
  },
});
