import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme';

interface StatRowProps {
  label: string;
  value: string;
  detail?: string;
}

export function StatRow({ label, value, detail }: StatRowProps) {
  return (
    <View style={styles.row}>
      <AppText variant="body" color={colors.parchmentDim}>
        {label}
      </AppText>
      <View style={styles.valueGroup}>
        {detail ? <AppText variant="caption">{detail}</AppText> : null}
        <AppText variant="heading">{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  valueGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
