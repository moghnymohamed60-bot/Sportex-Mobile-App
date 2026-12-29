export const colors = {
  navy: '#10182D',
  blue: '#176BFF',
  ink: '#1257D6',
  lime: '#B7F34A',
  bg: '#F4F7F8',
  steel: '#56647A',
  tint: '#E7F0FF',
  limeTint: '#EAF9CC',
  limeDark: '#3F5F00',
  red: '#B42318',
  redTint: '#FDECEA',
  border: '#DDE4EA',
  white: '#FFFFFF',
  field: '#F6F8FB',
  toggleOff: '#B7C2CE',
  hairline: 'rgba(16, 24, 45, 0.08)',
  /** Behind the splash animation. */
  night: '#070C17',
  /** Secondary text on navy. */
  mist: '#B8C2D6',
  overlay: 'rgba(16, 24, 45, 0.5)',
} as const;

export const fonts = {
  medium: 'Cairo_500Medium',
  semiBold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  wordmark: 'SpaceGrotesk_700Bold',
  tagline: 'SpaceGrotesk_500Medium',
} as const;

export const radius = { sm: 10, md: 14, lg: 16, xl: 20, sheet: 24, pill: 22 } as const;

/** Space between the screen edge and its content. */
export const gutter = 24;

export const touchTarget = 44;

export const shadows = {
  card: '0px 2px 8px rgba(16, 24, 45, 0.05)',
  bar: '0px 3px 6px rgba(16, 24, 45, 0.06)',
  sheet: '0px -4px 12px rgba(0, 0, 0, 0.12)',
} as const;
