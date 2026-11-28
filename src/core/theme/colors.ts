/**
 * App colors — taken from the Renew+ logo (assets/images/app_logo/brand-logo-renew.png):
 *   Brand blue  #0D6EB8  (RENEW wordmark, face)
 *   Brand green #2AAE6A  (leaves, "+")
 *   Brand teal  #17A497  (vine swashes)
 * To re-brand: change `primary`, `gradientStart` / `gradientEnd`, the brand* keys
 * and the *Soft / link / button shades below.
 */
export const lightColors = {
  primary: '#0D6EB8',
  secondary: '#5B6B82',

  // Header gradient (top-left -> bottom-right): brand blue -> deep teal
  gradientStart: '#0D6EB8',
  gradientEnd: '#0B7A72',

  // Logo accent colors
  brandGreen: '#2AAE6A',
  brandTeal: '#17A497',
  brandGreenSoft: '#E3F5EB',
  brandGreenText: '#14663D',

  tabIndicator: '#DDEDF8',

  background: '#F4F9F9',
  surface: '#FFFFFF',
  card: '#FFFFFF',

  text: '#14213D',
  textSecondary: '#5B6678',
  placeholder: '#5B6678',

  border: '#E2E8F0',

  inputBackground: '#F3F7FC',
  inputBorder: '#D3DFEC',

  link: '#0D6EB8',
  accent: '#2AAE6A',

  buttonBackground: '#0D6EB8',
  buttonText: '#FFFFFF',

  headerText: '#FFFFFF',

  statusBar: '#F4F9F9',

  success: '#2E7D32',
  error: '#D32F2F',
  errorBackground: '#FEF2F2',

  /* ---------- Dashboard ---------- */

  // Text + buttons on the primary/gradient header
  onPrimary: '#FFFFFF',
  onPrimaryMuted: '#D3ECF0',
  headerButtonBg: 'rgba(255,255,255,0.14)',
  headerButtonBorder: 'rgba(255,255,255,0.30)',
  headerCardBg: 'rgba(255,255,255,0.12)',
  headerCardBorder: 'rgba(255,255,255,0.24)',

  // Soft primary (active items, chips)
  primarySoft: '#E1EFFA',
  primarySoftText: '#0A548C',

  // Subtle panels inside cards
  subtleBackground: '#F1F7F8',

  // "On duty" pill + online dot (brand green)
  successSoft: '#E3F5EB',
  successText: '#14663D',
  onlineDot: '#2AAE6A',
  mutedChip: '#EDF1F6',

  // Notification badge
  badge: '#FFB547',
  badgeText: '#3D2300',

  // License alert
  warningBackground: '#FFF4E5',
  warningIconBackground: '#FFE2B8',
  warningText: '#6B3A00',

  // Shadows + modal backdrop (tinted with the brand navy)
  shadow: '#0B2440',
  overlay: 'rgba(11,36,64,0.45)',

  // Tile icon tints ("blue" is teal so it doesn't clash with the blue primary)
  tintBlueBg: '#DFF4F6',
  tintBlue: '#0E6476',
  tintOrangeBg: '#FDEBDD',
  tintOrange: '#8A3F0A',
  tintPurpleBg: '#EEE8FA',
  tintPurple: '#4E3591',
  tintPinkBg: '#FBE6EC',
  tintPink: '#8E2443',

  // Dashboard grid tiles: very light pastel card per tint (white-based UI)
  tilePrimary: '#EEF6FD',
  tileBlue: '#EBF8F8',
  tileOrange: '#FFF5EC',
  tilePurple: '#F5F1FD',
  tilePink: '#FDF1F5',
  tileGreen: '#EDF8F2',

  // Dashboard backdrop: soft blue -> mint wash behind the content
  backdropTop: '#E3EDF6',
  backdropBottom: '#D9ECE7',
  backdropShapeOpacity: '0.10',
};

export type ThemeColors = typeof lightColors;

// Typed with ThemeColors: TypeScript shows an error if a key is missing here
export const darkColors: ThemeColors = {
  primary: '#0D6EB8',
  secondary: '#B7C3D6',

  gradientStart: '#0B5C9A',
  gradientEnd: '#085A55',

  brandGreen: '#3DC47E',
  brandTeal: '#2BBFB0',
  brandGreenSoft: '#173A2A',
  brandGreenText: '#8BE0AE',

  tabIndicator: '#16303F',

  background: '#0F141B',
  surface: '#18202A',
  card: '#1E2733',

  text: '#F2F6FB',
  textSecondary: '#A3AFBF',
  placeholder: '#94A3B5',

  border: '#2C3746',

  inputBackground: '#1F2935',
  inputBorder: '#354355',

  link: '#7DB9F2',
  accent: '#3DC47E',

  buttonBackground: '#0D6EB8',
  buttonText: '#FFFFFF',

  headerText: '#FFFFFF',

  statusBar: '#0F141B',

  success: '#81C784',
  error: '#EF9A9A',
  errorBackground: '#3B2424',

  /* ---------- Dashboard ---------- */

  onPrimary: '#FFFFFF',
  onPrimaryMuted: '#BFE0E6',
  headerButtonBg: 'rgba(255,255,255,0.10)',
  headerButtonBorder: 'rgba(255,255,255,0.22)',
  headerCardBg: 'rgba(255,255,255,0.08)',
  headerCardBorder: 'rgba(255,255,255,0.18)',

  primarySoft: '#16304C',
  primarySoftText: '#9CC9F3',

  subtleBackground: '#243040',

  successSoft: '#173A2A',
  successText: '#8BE0AE',
  onlineDot: '#3DC47E',
  mutedChip: '#2C3746',

  badge: '#FFB547',
  badgeText: '#3D2300',

  warningBackground: '#3A2C17',
  warningIconBackground: '#4D3A1E',
  warningText: '#FFCF8A',

  shadow: '#000000',
  overlay: 'rgba(0,0,0,0.6)',

  tintBlueBg: '#16343A',
  tintBlue: '#8AD6E3',
  tintOrangeBg: '#3D2A1C',
  tintOrange: '#F5B58A',
  tintPurpleBg: '#2E2640',
  tintPurple: '#C6B4F2',
  tintPinkBg: '#3E2229',
  tintPink: '#F2A6BC',

  tilePrimary: '#172636',
  tileBlue: '#14292C',
  tileOrange: '#2A2119',
  tilePurple: '#221F30',
  tilePink: '#2B1C22',
  tileGreen: '#15291F',

  backdropTop: '#0D1621',
  backdropBottom: '#0A1B1B',
  backdropShapeOpacity: '0.16',
};
