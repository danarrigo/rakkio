import { Platform, StyleSheet, useColorScheme, type TextStyle } from 'react-native'

// Tide Almanac: chart-ink navy shell over a sea-mist surface. Neutrals are
// tinted from the sea; buoy orange is reserved for "now" and capture.
const light = {
  shell: '#0E2A3B',
  onShell: '#FFFFFF',
  onShellMuted: '#9DBFC4',
  surface: '#F4F7F7',
  surfaceContainer: '#E7EEEE',
  surfaceContainerHigh: '#D9E4E6',
  onSurface: '#13303F',
  onSurfaceVariant: '#4F6873',
  outline: '#CBD9DB',
  outlineStrong: '#8FA8AE',
  primary: '#1F5D73',
  onPrimary: '#FFFFFF',
  primaryContainer: '#C6DDE0',
  onPrimaryContainer: '#0E2A3B',
  tideFill: '#1F5D73',
  tideLine: '#8FC7C9',
  tideOver: '#E4572E',
  buoy: '#E4572E',
  onBuoy: '#FFFFFF',
  warnContainer: '#FDE4DC',
  onWarnContainer: '#A8361A',
  error: '#B3261E',
  scrim: 'rgba(14, 42, 59, 0.4)',
}

const dark: typeof light = {
  shell: '#0F2A3A',
  onShell: '#EAF4F4',
  onShellMuted: '#8FB2B8',
  surface: '#0B161B',
  surfaceContainer: '#132228',
  surfaceContainerHigh: '#1B2E35',
  onSurface: '#DCE8EA',
  onSurfaceVariant: '#9AB2B9',
  outline: '#24363D',
  outlineStrong: '#4C6670',
  primary: '#8FC7C9',
  onPrimary: '#0E2A3B',
  primaryContainer: '#1F4D5E',
  onPrimaryContainer: '#DDF0F1',
  tideFill: '#1F5D73',
  tideLine: '#8FC7C9',
  tideOver: '#F06A43',
  buoy: '#F06A43',
  onBuoy: '#FFFFFF',
  warnContainer: '#4A2117',
  onWarnContainer: '#FFB59F',
  error: '#F2B8B5',
  scrim: 'rgba(0, 0, 0, 0.5)',
}

export type Colors = typeof light

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light
}

const condensed = Platform.select({ android: 'sans-serif-condensed', default: undefined })

// Four sizes only; rank is carried by weight and figures, not size jumps.
export const type = StyleSheet.create({
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  support: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  supportStrong: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  time: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    fontFamily: condensed,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    fontFamily: condensed,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
}) satisfies Record<string, TextStyle>

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const
export const gutter = space.xl
