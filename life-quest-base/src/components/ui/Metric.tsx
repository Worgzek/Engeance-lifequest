import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, spacing } from '@/theme';

interface MetricProps {
  label: string;
  value: string;
}

export function Metric({ label, value }: MetricProps) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" color={colors.muted}>
        {label}
      </AppText>
      <AppText variant="stat">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  metric: {
    flexGrow: 1,
    flexBasis: 96,
    minWidth: 96,
    gap: spacing.xs,
  },
});
