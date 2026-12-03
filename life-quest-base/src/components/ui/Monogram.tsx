import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme';

interface MonogramProps {
  name: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  const first = parts[0];
  if (!first) {
    return '?';
  }
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  const letters = `${first.charAt(0)}${last ? last.charAt(0) : ''}`;
  return letters.toUpperCase();
}

export function Monogram({ name }: MonogramProps) {
  return (
    <View style={styles.frame} accessibilityElementsHidden>
      <AppText variant="heading">{initials(name)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
