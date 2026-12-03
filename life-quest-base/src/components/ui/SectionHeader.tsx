import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, spacing } from '@/theme';

interface SectionHeaderProps {
  title: string;
  aside?: string;
}

export function SectionHeader({ title, aside }: SectionHeaderProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <AppText variant="label" style={styles.title}>
          {title}
        </AppText>
        {aside ? (
          <AppText variant="caption" style={styles.aside}>
            {aside}
          </AppText>
        ) : null}
      </View>
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    flexShrink: 1,
  },
  aside: {
    flexShrink: 1,
    textAlign: 'right',
  },
  rule: {
    height: 1,
    backgroundColor: colors.lineStrong,
  },
});
