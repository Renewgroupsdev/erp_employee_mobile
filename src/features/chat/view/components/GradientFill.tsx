import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useAppThemeContext } from '../../../../core/theme/useAppTheme';

/** Brand gradient behind the content of its parent (the parent clips it: overflow hidden) */
const GradientFill = () => {
  const { colors } = useAppThemeContext();
  return (
    // The View fills the padding too; an Svg alone leaves it out
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="chatFill" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.gradientStart} />
            <Stop offset="1" stopColor={colors.gradientEnd} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#chatFill)" />
      </Svg>
    </View>
  );
};

export default memo(GradientFill);
