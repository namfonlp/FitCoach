/**
 * Single dark palette. The app commits to one look, so every colour lives here
 * and nothing reads the system colour scheme.
 */
export const colors = {
  bg: '#0E1015',
  surface: '#171A22',
  surfaceAlt: '#1E222C',
  border: '#2B3040',
  borderSoft: '#232838',

  text: '#F3F5F9',
  textDim: '#98A1B4',
  textFaint: '#6B7385',

  accent: '#B8FF4F',
  accentDim: '#2F3D18',
  onAccent: '#12180A',

  blue: '#5B9DFF',
  green: '#4FE0A8',
  orange: '#FFA95C',
  purple: '#B58CFF',
  pink: '#FF7BB0',
  red: '#FF6B6B',
  yellow: '#FFD65C',

  // Extra hues so all seventeen scale readings stay tellable apart in charts.
  cyan: '#4FD3E0',
  indigo: '#8B9BFF',
  coral: '#FF8F6B',
  mint: '#7BE3B8',
  gold: '#E8C55C',
  lavender: '#CBA7FF',
  rose: '#FF9FC2',
  sand: '#D8C08A',
  steel: '#8FA3C0',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

export const font = {
  h1: { fontSize: 28, fontWeight: '800' },
  h2: { fontSize: 21, fontWeight: '700' },
  h3: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '500' },
  label: { fontSize: 13, fontWeight: '600' },
  caption: { fontSize: 12, fontWeight: '500' },
} as const;

/** Avatar background colours, picked by member index so they stay stable. */
export const avatarPalette = [
  colors.blue,
  colors.green,
  colors.orange,
  colors.purple,
  colors.pink,
  colors.yellow,
] as const;
