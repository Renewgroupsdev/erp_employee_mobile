import React, { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { IconProps } from './Icons';

export const SearchIcon = memo(({ color, size = 20, strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="11" cy="11" r="7" />
    <Path d="M20 20l-3.5-3.5" />
  </Svg>
));
