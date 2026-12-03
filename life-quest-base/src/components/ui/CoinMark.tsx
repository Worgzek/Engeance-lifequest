import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme';

export function CoinMark() {
  return (
    <View style={styles.coin} accessibilityElementsHidden>
      <AppText variant="label" color={colors.ink} style={styles.mark}>
        G
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  coin: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 0,
  },
});
