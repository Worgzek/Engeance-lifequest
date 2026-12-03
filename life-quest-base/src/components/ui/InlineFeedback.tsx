import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { SoftFade } from '@/components/ui/SoftFade';
import { colors, spacing } from '@/theme';

interface InlineFeedbackProps {
  message: string | null;
  tone?: 'success' | 'danger';
}

/** Compact success or error line used after purchases, equip, and allocation. */
export function InlineFeedback({ message, tone = 'success' }: InlineFeedbackProps) {
  if (!message) {
    return null;
  }
  return (
    <SoftFade>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.row, tone === 'danger' ? styles.danger : styles.success]}
      >
        <AppText variant="caption" color={tone === 'danger' ? colors.danger : colors.sage}>
          {message}
        </AppText>
      </View>
    </SoftFade>
  );
}

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  success: {
    borderColor: colors.sage,
    backgroundColor: colors.surfaceMuted,
  },
  danger: {
    borderColor: colors.danger,
    backgroundColor: colors.surfaceMuted,
  },
});
