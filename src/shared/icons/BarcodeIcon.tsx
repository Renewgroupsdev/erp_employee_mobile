import React, { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { IconProps } from './Icons';

/** Barcode: scan frame corners + vertical bars */
const BarcodeIcon = ({ color, size = 22, strokeWidth = 1.8 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 8V6a2 2 0 0 1 2-2h2" />
    <Path d="M16 4h2a2 2 0 0 1 2 2v2" />
    <Path d="M20 16v2a2 2 0 0 1-2 2h-2" />
    <Path d="M8 20H6a2 2 0 0 1-2-2v-2" />
    <Path d="M8 9v6M11 9v6M14 9v6M16.5 9v6" />
  </Svg>
);

export default memo(BarcodeIcon);
