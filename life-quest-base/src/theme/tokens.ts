export const colors = {
  background: '#0B0A08',
  backgroundRaised: '#12110E',
  surface: '#191712',
  surfaceMuted: '#14130F',
  line: '#3A3328',
  lineStrong: '#5A4A32',
  gold: '#C4A46A',
  goldBright: '#E8D5A3',
  goldDeep: '#8C6E3A',
  ink: '#14110C',
  ivory: '#F3EBDD',
  parchment: '#E6D5B8',
  parchmentDim: '#B6A48A',
  muted: '#8E8373',
  faint: '#5E564C',
  danger: '#A84B42',
  sage: '#7F9A76',
  track: '#2A261F',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 2,
  sm: 4,
} as const;

export const layout = {
  contentMaxWidth: 1120,
  tabletMaxWidth: 960,
  formMaxWidth: 680,
  sidebarWidth: 232,
  screenPadding: spacing.xl,
  tabBarMinHeight: 56,
  touchTarget: 44,
} as const;

/** Short, purposeful motion used by press feedback and notices. */
export const motion = {
  instant: 120,
  fast: 180,
  progress: 420,
  pressScale: 0.985,
  pressOpacity: 0.72,
} as const;
