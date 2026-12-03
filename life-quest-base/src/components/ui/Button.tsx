import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { colors, layout, motion, radius, spacing } from '@/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'secondary';
  disabled?: boolean;
}

export function Button({ label, onPress, tone = 'primary', disabled = false }: ButtonProps) {
  const primary = tone === 'primary';
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (disabled || reducedMotion) {
          return;
        }
        scale.value = withTiming(motion.pressScale, { duration: motion.instant });
      }}
      onPressOut={() => {
        if (disabled || reducedMotion) {
          return;
        }
        scale.value = withTiming(1, { duration: motion.instant });
      }}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && !disabled ? (primary ? styles.pressedPrimary : styles.pressedSecondary) : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Animated.View style={[styles.content, animated]}>
        <AppText
          variant="label"
          color={disabled ? colors.muted : primary ? colors.ink : colors.gold}
          style={styles.label}
        >
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  content: {
    width: '100%',
    alignItems: 'center',
  },
  primary: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderColor: colors.goldDeep,
  },
  pressedPrimary: {
    backgroundColor: colors.goldBright,
    borderColor: colors.goldBright,
  },
  pressedSecondary: {
    backgroundColor: colors.surface,
  },
  disabled: {
    backgroundColor: colors.track,
    borderColor: colors.line,
  },
  label: {
    textAlign: 'center',
    flexShrink: 1,
  },
});
