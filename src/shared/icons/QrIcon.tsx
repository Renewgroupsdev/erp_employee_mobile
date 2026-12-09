import React, { memo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { IconProps } from './Icons';

/** QR scan frame: corner brackets + three finder squares */
const QrIcon = ({ color, size = 22, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 8V6a2 2 0 0 1 2-2h2" />
    <Path d="M16 4h2a2 2 0 0 1 2 2v2" />
    <Path d="M20 16v2a2 2 0 0 1-2 2h-2" />
    <Path d="M8 20H6a2 2 0 0 1-2-2v-2" />
    <Rect x="8" y="8" width="3" height="3" rx="0.5" />
    <Rect x="13" y="8" width="3" height="3" rx="0.5" />
    <Rect x="8" y="13" width="3" height="3" rx="0.5" />
    <Path d="M13 13h3v3" />
  </Svg>
);

export default memo(QrIcon);
