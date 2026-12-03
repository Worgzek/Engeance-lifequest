import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Sidebar } from '@/components/navigation/Sidebar';
import { RewardNotice } from '@/components/quests/RewardNotice';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors } from '@/theme';

export function AppShell({ children }: { children: ReactNode }) {
  const { isMobile } = useLayoutMode();
  const pathname = usePathname();
  const showSidebar =
    !isMobile && !pathname.startsWith('/onboarding') && !pathname.startsWith('/auth');

  return (
    <View style={styles.root}>
      {showSidebar ? <Sidebar /> : null}
      <View style={styles.content}>{children}</View>
      <RewardNotice />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
});
