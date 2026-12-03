import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from '@/theme';

interface SoftFadeProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Small upward settle for sheets and banners. */
  rise?: number;
}

/** Opacity fade with an optional short rise. Respects reduced motion. */
export function SoftFade({ children, style, rise = 0 }: SoftFadeProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const translateY = useSharedValue(reducedMotion || rise === 0 ? 0 : rise);
  const animated = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    opacity.value = withTiming(1, { duration: motion.fast });
    translateY.value = withTiming(0, { duration: motion.fast });
  }, [opacity, reducedMotion, rise, translateY]);

  return <Animated.View style={[styles.root, style, animated]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
});
