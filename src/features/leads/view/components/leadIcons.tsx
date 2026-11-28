import React, { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { IconProps } from '../../../../shared/icons/Icons';

/** Small icons only the leads screens use (the shared set has no search / plus / back) */
const Frame = ({ color, size = 20, strokeWidth = 2, children }: IconProps & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const SearchIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="M20 20l-3.5-3.5" />
  </Frame>
));

export const PlusIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M12 5v14M5 12h14" />
  </Frame>
));

export const MaleIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Circle cx="10" cy="14" r="5" />
    <Path d="M14 10l6-6M15 4h5v5" />
  </Frame>
));

export const FemaleIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Circle cx="12" cy="9" r="5" />
    <Path d="M12 14v7M9 18h6" />
  </Frame>
));

export const OtherGenderIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Circle cx="12" cy="12" r="4" />
    <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </Frame>
));
