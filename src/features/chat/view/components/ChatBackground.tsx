import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';

import { useAppThemeContext } from '../../../../core/theme/useAppTheme';

/** Soft color wash with small leaves, drops, bubbles and stars behind the messages */
const ChatBackground = () => {
  const { colors, isDark } = useAppThemeContext();
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.backdropTop} />
          <Stop offset="1" stopColor={colors.backdropBottom} />
        </LinearGradient>
        <Pattern id="doodle" width="150" height="150" patternUnits="userSpaceOnUse">
          <G stroke={colors.primary} strokeOpacity={isDark ? 0.22 : 0.1} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Path d="M18 34c0-12 9-19 22-19 0 13-8 21-20 21M18 40c2-8 7-13 13-16" />
            <Path d="M98 18c6 8 9 12 9 17a9 9 0 0 1-18 0c0-5 3-9 9-17z" />
            <Path d="M66 74c9 0 15 5 15 12s-6 12-15 12l-4 0-7 5 2-7c-4-2-6-6-6-10 0-7 6-12 15-12z" />
            <Path d="M126 82l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
            <Path d="M22 112a7 7 0 0 1 12-2 7 7 0 0 1 12 2c0 7-7 12-12 16-5-4-12-9-12-16z" />
            <Path d="M100 124h18M109 115v18" />
          </G>
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#wash)" />
      <Rect width="100%" height="100%" fill="url(#doodle)" />
    </Svg>
  );
};

export default memo(ChatBackground);
