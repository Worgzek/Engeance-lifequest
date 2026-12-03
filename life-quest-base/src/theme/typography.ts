import type { TextStyle } from 'react-native';

import { fonts } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

export const textVariants = {
  display: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 40,
    color: colors.ivory,
    letterSpacing: 0.2,
  },
  title: {
    fontFamily: fonts.title,
    fontSize: 26,
    lineHeight: 34,
    color: colors.ivory,
    letterSpacing: 0.15,
  },
  heading: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ivory,
    letterSpacing: 0.1,
  },
  stat: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    color: colors.ivory,
  },
  label: {
    fontFamily: fonts.label,
    fontSize: 11,
    lineHeight: 16,
    color: colors.gold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.parchment,
  },
  subtitle: {
    fontFamily: fonts.bodyItalic,
    fontSize: 16,
    lineHeight: 24,
    color: colors.parchmentDim,
  },
  caption: {
    fontFamily: fonts.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.parchmentDim,
  },
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textVariants;
