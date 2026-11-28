import { Platform, ViewStyle } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';

/** The accent colors a card can use (all come from the theme, so light + dark both work) */
export type Tint = 'primary' | 'blue' | 'orange' | 'purple' | 'green' | 'pink';

export interface TintColors {
  /** Soft chip / ring color */
  bg: string;
  /** Icon, accent bar and accent text */
  fg: string;
  /** Very light pastel card background */
  tile: string;
}

export const getTint = (c: ThemeColors, tint: Tint): TintColors => {
  switch (tint) {
    case 'blue':
      return { bg: c.tintBlueBg, fg: c.tintBlue, tile: c.tileBlue };
    case 'orange':
      return { bg: c.tintOrangeBg, fg: c.tintOrange, tile: c.tileOrange };
    case 'purple':
      return { bg: c.tintPurpleBg, fg: c.tintPurple, tile: c.tilePurple };
    case 'green':
      return { bg: c.successSoft, fg: c.successText, tile: c.tileGreen };
    case 'pink':
      return { bg: c.tintPinkBg, fg: c.tintPink, tile: c.tilePink };
    case 'primary':
    default:
      return { bg: c.primarySoft, fg: c.primarySoftText, tile: c.tilePrimary };
  }
};

/** Card shadow that works in light and dark mode */
export const cardShadow = (c: ThemeColors, isDark: boolean, strong = true): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: c.shadow,
      shadowOpacity: isDark ? 0.45 : strong ? 0.1 : 0.06,
      shadowRadius: strong ? 16 : 6,
      shadowOffset: { width: 0, height: strong ? 8 : 2 },
    },
    android: { elevation: strong ? 6 : 2 },
    default: {},
  }) ?? {};
