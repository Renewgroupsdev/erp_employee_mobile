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

export const ChevronDownIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M6 9l6 6 6-6" />
  </Frame>
));

export const TrashIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Frame>
));

export const ShareIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Circle cx="18" cy="5" r="2.5" />
    <Circle cx="6" cy="12" r="2.5" />
    <Circle cx="18" cy="19" r="2.5" />
    <Path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
  </Frame>
));

export const DownloadIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Frame>
));

export const ClipboardIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M9 4h6v3H9zM8 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-2M9 12h6M9 16h4" />
  </Frame>
));

export const SaveIcon = memo((p: IconProps) => (
  <Frame {...p}>
    <Path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />
  </Frame>
));
