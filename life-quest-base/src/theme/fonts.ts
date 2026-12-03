import {
  BeVietnamPro_400Regular,
  BeVietnamPro_400Regular_Italic,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
} from '@expo-google-fonts/be-vietnam-pro';

/**
 * Be Vietnam Pro covers Vietnamese diacritics cleanly for both en and vi.
 * Cinzel / Cormorant Garamond lacked many Vietnamese glyphs and fell back poorly.
 */
export const fontAssets = {
  BeVietnamPro_400Regular,
  BeVietnamPro_400Regular_Italic,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
} as const;

export const fonts = {
  display: 'BeVietnamPro_700Bold',
  title: 'BeVietnamPro_700Bold',
  heading: 'BeVietnamPro_600SemiBold',
  label: 'BeVietnamPro_600SemiBold',
  body: 'BeVietnamPro_400Regular',
  bodyStrong: 'BeVietnamPro_500Medium',
  bodyItalic: 'BeVietnamPro_400Regular_Italic',
  caption: 'BeVietnamPro_400Regular',
} as const;
