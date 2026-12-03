import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, layout, spacing } from '@/theme';

function iconName(routeName: string, focused: boolean): keyof typeof Ionicons.glyphMap {
  switch (routeName) {
    case 'index':
      return focused ? 'home' : 'home-outline';
    case 'quests':
      return focused ? 'book' : 'book-outline';
    case 'campaign':
      return focused ? 'map' : 'map-outline';
    case 'character':
      return focused ? 'shield' : 'shield-outline';
    case 'rewards':
      return focused ? 'diamond' : 'diamond-outline';
    case 'progress':
      return focused ? 'flag' : 'flag-outline';
    default:
      return focused ? 'ellipse' : 'ellipse-outline';
  }
}

export function LifeQuestTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {state.routes.map((route, index) => {
        const descriptor = descriptors[route.key];
        const focused = state.index === index;
        const title = descriptor?.options.title;
        const label = typeof title === 'string' ? title : route.name;
        const color = focused ? colors.goldBright : colors.faint;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            onLongPress={() => {
              emitter.emit({ type: 'tabLongPress', target: route.key });
            }}
            style={({ pressed }) => [styles.tab, pressed ? styles.tabPressed : null]}
          >
            <View style={[styles.marker, focused ? styles.markerActive : null]} />
            <Ionicons name={iconName(route.name, focused)} size={20} color={color} />
            <AppText variant="label" color={color} numberOfLines={2} style={styles.label} adjustsFontSizeToFit>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundRaised,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.sm,
  },
  tab: {
    flex: 1,
    minHeight: layout.tabBarMinHeight,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  marker: {
    width: 16,
    height: 2,
    backgroundColor: 'transparent',
  },
  markerActive: {
    backgroundColor: colors.gold,
  },
  tabPressed: {
    opacity: 0.72,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0,
    textAlign: 'center',
  },
});
