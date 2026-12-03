import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme';

interface BadgeProps {
  label: string;
  color?: string;
}

export function Badge({ label, color = colors.goldBright }: BadgeProps) {
  return (
    <View style={styles.badge}>
      <AppText variant="label" color={color} numberOfLines={2} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexShrink: 1,
  },
  label: {
    letterSpacing: 0.6,
    flexShrink: 1,
  },
});
