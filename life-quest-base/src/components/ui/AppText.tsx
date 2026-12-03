import type { ReactNode } from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { textVariants, type TextVariant } from '@/theme/typography';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

export function AppText({
  variant = 'body',
  color,
  style,
  children,
  ...rest
}: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      style={[textVariants[variant], color ? { color } : null, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}
