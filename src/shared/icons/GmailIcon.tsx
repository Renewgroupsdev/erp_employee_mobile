import React, { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { IconProps } from './Icons';

/** Gmail "M" envelope in its own brand colors (ignores `color`, so it looks right on any header) */
const GmailIcon = ({ size = 22 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill="#EA4335" d="M2 6.5v11A1.5 1.5 0 0 0 3.5 19H5V9.4L12 14.6l7-5.2V19h1.5a1.5 1.5 0 0 0 1.5-1.5v-11c0-1.9-2.2-3-3.7-1.8L12 9.1 5.7 4.7C4.2 3.5 2 4.6 2 6.5Z" />
    <Path fill="#4285F4" d="M19 9.4V19h1.5a1.5 1.5 0 0 0 1.5-1.5V6.5c0-.4-.1-.8-.3-1.1L19 9.4Z" />
    <Path fill="#34A853" d="M5 19V9.4L2.3 5.4c-.2.3-.3.7-.3 1.1v11A1.5 1.5 0 0 0 3.5 19H5Z" />
    <Path fill="#FBBC04" d="M19 4.9v4.5l2.7-4c-.3-.9-1.3-1.5-2.7-.5Z" />
    <Path fill="#C5221F" d="M5 4.9v4.5l-2.7-4c.3-.9 1.3-1.5 2.7-.5Z" />
  </Svg>
);

export default memo(GmailIcon);
