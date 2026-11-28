import React, { memo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import useAppTheme from '../../../../core/theme/useAppTheme';

/**
 * Decorative screen background for the dashboard (sits behind everything).
 *   - Soft brand wash: backdropTop (blue-ish) -> backdropBottom (mint)
 *   - Two large faint circles in brand blue / green
 *   - A thin ring + a leaf shape, echoing the Renew+ logo
 * Colors live in core/theme/colors.ts (backdrop* keys), so light + dark both work.
 */
const DashboardBackdrop = () => {
  const c = useAppTheme();
  const o = Number(c.backdropShapeOpacity);
  const { width, height } = useWindowDimensions();
  // Leaf cluster anchor: near the right edge, lower part of the screen
  const leafX = width - 80;
  const leafY = height * 0.7;

  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id="dashWash" x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={c.backdropTop} />
          <Stop offset="1" stopColor={c.backdropBottom} />
        </LinearGradient>
        <LinearGradient id="dashBlob" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={c.primary} stopOpacity={o * 1.4} />
          <Stop offset="1" stopColor={c.brandTeal} stopOpacity={o * 0.4} />
        </LinearGradient>
      </Defs>

      <Rect x="0" y="0" width="100%" height="100%" fill="url(#dashWash)" />

      {/* Big soft circles */}
      <Circle cx="105%" cy="42%" r="150" fill="url(#dashBlob)" />
      <Circle cx="-8%" cy="88%" r="130" fill={c.brandGreen} fillOpacity={o} />

      {/* Thin ring */}
      <Circle cx="12%" cy="40%" r="46" fill="none" stroke={c.primary} strokeOpacity={o * 1.6} strokeWidth={1.5} />

      {/* Leaf motif (like the logo leaves), bottom-right */}
      <G opacity={o * 2.2}>
        <Path
          d="M0,0 C18,-30 52,-34 70,-20 C52,6 20,12 0,0 Z"
          fill={c.brandGreen}
          transform={`translate(${leafX}, ${leafY}) rotate(-28)`}
        />
        <Path
          d="M0,0 C14,-22 40,-26 54,-15 C40,5 15,9 0,0 Z"
          fill={c.brandTeal}
          transform={`translate(${leafX + 28}, ${leafY - 40}) rotate(-70)`}
        />
      </G>
    </Svg>
  );
};

export default memo(DashboardBackdrop);
