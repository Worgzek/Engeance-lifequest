import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, spacing } from '@/theme';

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function ScreenHeader({ eyebrow, title, subtitle }: ScreenHeaderProps) {
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{eyebrow}</AppText>
      <AppText variant="title" style={styles.title}>
        {title}
      </AppText>
      {subtitle ? <AppText variant="subtitle">{subtitle}</AppText> : null}
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
  rule: {
    marginTop: spacing.sm,
    height: 1,
    backgroundColor: colors.line,
  },
});
