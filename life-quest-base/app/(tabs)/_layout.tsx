import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { LifeQuestTabBar } from '@/components/navigation/LifeQuestTabBar';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useSessionStore } from '@/stores/sessionStore';
import { colors } from '@/theme/tokens';

export default function TabLayout() {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const needsOnboarding = useSessionStore((state) => state.needsOnboarding);

  if (needsOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      tabBar={(props) => (isMobile ? <LifeQuestTabBar {...props} /> : null)}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: isMobile ? undefined : { display: 'none', height: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('navigation.home') }} />
      <Tabs.Screen name="quests" options={{ title: t('navigation.quests') }} />
      <Tabs.Screen name="campaign" options={{ title: t('navigation.campaign') }} />
      <Tabs.Screen name="character" options={{ title: t('navigation.character') }} />
      <Tabs.Screen name="rewards" options={{ title: t('navigation.rewards') }} />
      <Tabs.Screen name="progress" options={{ title: t('navigation.progress') }} />
    </Tabs>
  );
}
