import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLayoutMode } from '@/layout/useLayoutMode';
import { spacing } from '@/theme';

interface ResponsiveColumnsProps {
  main: ReactNode;
  aside?: ReactNode;
}

export function ResponsiveColumns({ main, aside }: ResponsiveColumnsProps) {
  const { mode } = useLayoutMode();
  // Mobile stacks. Tablet and desktop use a two-column layout.
  if (!aside || mode === 'mobile') {
    return (
      <View style={styles.stack}>
        {main}
        {aside}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={[styles.main, mode === 'tablet' ? styles.mainTablet : null]}>{main}</View>
      <View style={[styles.aside, mode === 'tablet' ? styles.asideTablet : null]}>{aside}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xl,
  },
  main: {
    flex: 1.4,
    gap: spacing.lg,
    minWidth: 0,
  },
  mainTablet: {
    flex: 1.2,
  },
  aside: {
    flex: 1,
    gap: spacing.lg,
    minWidth: 0,
  },
  asideTablet: {
    flex: 0.95,
    maxWidth: 420,
  },
});
