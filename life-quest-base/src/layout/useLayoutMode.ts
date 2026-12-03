import { useWindowDimensions } from 'react-native';

export const breakpoints = {
  tablet: 768,
  desktop: 1100,
} as const;

export type LayoutMode = 'mobile' | 'tablet' | 'desktop';

export function layoutModeFor(width: number): LayoutMode {
  if (width >= breakpoints.desktop) {
    return 'desktop';
  }
  if (width >= breakpoints.tablet) {
    return 'tablet';
  }
  return 'mobile';
}

export function useLayoutMode(): {
  mode: LayoutMode;
  width: number;
  isMobile: boolean;
} {
  const { width } = useWindowDimensions();
  const mode = layoutModeFor(width);
  return { mode, width, isMobile: mode === 'mobile' };
}
