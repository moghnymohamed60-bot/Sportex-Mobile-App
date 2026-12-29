/**
 * The brand sheet: Midnight Navy, Electric Blue, Neon Lime, Ice White and Steel Grey. The other
 * colours are tints and shades of these, or say that something is right, waiting or wrong.
 */
export const colors = {
  /** Midnight Navy. */
  navy: '#101B2D',
  /** Electric Blue. */
  blue: '#176BFF',
  /** Blue text, and a pressed blue button. */
  ink: '#1257D6',
  /** Neon Lime. */
  lime: '#B7F34A',
  /** Ice White. */
  bg: '#F4F7FB',
  /** Steel Grey, a shade darker: small text in #68758A misses a contrast of 4.5 on Ice White. */
  steel: '#56647A',
  tint: '#E7F0FF',
  limeTint: '#EAF9CC',
  limeDark: '#3F5F00',
  red: '#B42318',
  redTint: '#FDECEA',
  /** Pressed red button, and a pressed soft red one. */
  redDark: '#8E1B12',
  redSoft: '#FAD9D5',
  border: '#DDE4EA',
  white: '#FFFFFF',
  amber: '#6B4500',
  amberTint: '#FFF4DB',
  green: '#1E7B3A',
  greenTint: '#E6F5EA',
  greyTint: '#E3E7EE',
  /** Bars and dots that carry no text. */
  silver: '#C9D4E3',
  /** Further shares of a bar chart, beside navy and blue. */
  olive: '#5F8E17',
  sky: '#5A8FE8',
  field: '#F6F8FB',
  toggleOff: '#B7C2CE',
  /** Secondary text on navy. */
  mist: '#B8C2D6',
  overlay: 'rgba(16, 27, 45, 0.5)',
} as const;

export const fonts = {
  regular: 'Cairo_400Regular',
  medium: 'Cairo_500Medium',
  semiBold: 'Cairo_600SemiBold',
  wordmark: 'SpaceGrotesk_700Bold',
  tagline: 'SpaceGrotesk_500Medium',
} as const;

/** `md` is for buttons, fields and photos in a card, `lg` for cards. */
export const radius = { sm: 8, md: 12, lg: 16, sheet: 24, pill: 22 } as const;

/** Every gap and padding is one of these, on a 4 point grid. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** Space between the screen edge and its content. */
export const gutter = space.xl;

export const touchTarget = 44;

export const shadows = {
  card: '0px 2px 8px rgba(16, 27, 45, 0.05)',
  sheet: '0px -4px 12px rgba(16, 27, 45, 0.12)',
} as const;

/** One duration for screens, toasts and fades. Nothing in the app loops. */
export const motion = { duration: 220 } as const;

/** A card, a row or an icon while a finger is on it. `Button` has its own colours for this. */
export const pressedStyle = { opacity: 0.8, transform: [{ scale: 0.98 }] };
