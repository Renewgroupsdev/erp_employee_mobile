import React, { memo, ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

export interface IconProps {
  color: string;
  size?: number;
  strokeWidth?: number;
}

interface BaseProps extends IconProps {
  children: ReactNode;
}

const IconBase = ({ color, size = 20, strokeWidth = 1.8, children }: BaseProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <G
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </G>
  </Svg>
);

export const UserIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="8" r="4" />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </IconBase>
));

export const LockIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </IconBase>
));

export const EyeIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
    <Circle cx="12" cy="12" r="3" />
  </IconBase>
));

export const EyeOffIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M3 3l18 18" />
    <Path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3 3.8M6.5 6.6C3.9 8.3 2.5 12 2.5 12s3.5 7 9.5 7a9.4 9.4 0 0 0 4.4-1.1" />
    <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </IconBase>
));

export const ArrowRightIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M5 12h14" />
    <Path d="M13 6l6 6-6 6" />
  </IconBase>
));

export const AlertIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M12 7.5v5" />
    <Path d="M12 16.2v.3" />
  </IconBase>
));

export const CheckIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M5 12.5l4.5 4.5L19 7.5" />
  </IconBase>
));

export const HomeIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M3.5 10.5L12 3.5l8.5 7" />
    <Path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9" />
  </IconBase>
));

export const CalendarIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <Path d="M3.5 10h17" />
    <Path d="M8 3v4" />
    <Path d="M16 3v4" />
  </IconBase>
));

export const BellIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
    <Path d="M10 20a2.2 2.2 0 0 0 4 0" />
  </IconBase>
));

export const SettingsIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </IconBase>
));

export const GridIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <Rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <Rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <Rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </IconBase>
));

export const UsersIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="9" cy="8" r="3.5" />
    <Path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
    <Path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
    <Path d="M18 14.3c2.1.7 3.5 2.6 3.5 5.7" />
  </IconBase>
));

export const LocationIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <Circle cx="12" cy="10" r="2.5" />
  </IconBase>
));

/* ------------------------------------------------------------------
 * Dashboard icons (added)
 * ------------------------------------------------------------------ */

export const MenuIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M4 7h16" />
    <Path d="M4 12h16" />
    <Path d="M4 17h10" />
  </IconBase>
));

export const PhoneIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M21 16.4v2.9a2 2 0 0 1-2.2 2 19.6 19.6 0 0 1-8.5-3 19.3 19.3 0 0 1-6-6A19.6 19.6 0 0 1 1.3 3.7 2 2 0 0 1 3.3 1.5h2.9a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L7.2 9.2a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2.2z" />
  </IconBase>
));

export const MailIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
    <Path d="M3 6.5l9 6.5 9-6.5" />
  </IconBase>
));

export const IdCardIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="2.5" y="5" width="19" height="14" rx="2.5" />
    <Circle cx="8.5" cy="11" r="2" />
    <Path d="M5.5 16c.6-1.4 1.7-2 3-2s2.4.6 3 2" />
    <Path d="M14 10h4.5" />
    <Path d="M14 13.5h3" />
  </IconBase>
));

export const EditIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M12 20h9" />
    <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </IconBase>
));

export const ChevronRightIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M9 18l6-6-6-6" />
  </IconBase>
));

export const CloseIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M6 6l12 12" />
    <Path d="M18 6L6 18" />
  </IconBase>
));

export const AwardIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="8.5" r="5.5" />
    <Path d="M8.5 13l-1.2 8.5 4.7-2.8 4.7 2.8-1.2-8.5" />
  </IconBase>
));

export const BuildingIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M3 21h18" />
    <Path d="M5 21V7.5l7-4 7 4V21" />
    <Path d="M12 9.5v6" />
    <Path d="M9 12.5h6" />
  </IconBase>
));

export const ClockIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M12 7v5l3 2" />
  </IconBase>
));

export const ShieldIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M12 2.5l8 3.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    <Path d="M9 12l2 2 4-4" />
  </IconBase>
));

export const WarningIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <Path d="M12 9v4" />
    <Path d="M12 17h.01" />
  </IconBase>
));

export const LogoutIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <Path d="M16 17l5-5-5-5" />
    <Path d="M21 12H9" />
  </IconBase>
));

export const MoonIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z" />
  </IconBase>
));

export const SunIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="12" r="4" />
    <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </IconBase>
));

export const PhoneSettingsIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="6" y="2.5" width="12" height="19" rx="2.5" />
    <Path d="M11 18h2" />
  </IconBase>
));

/** Person walking in through a door */
export const WalkInIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M14 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5" />
    <Circle cx="8" cy="5" r="2" />
    <Path d="M8 7.5v6l-2.5 7.5M8 13.5l2.5 7.5M5 10.5l3-3 3 3" />
  </IconBase>
));

/** Bill / receipt */
export const ReceiptIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5-2 1.5-2.5-1.5L5 21z" />
    <Path d="M9 8h6M9 12h6M9 16h3" />
  </IconBase>
));

/** Treatment / stethoscope */
export const StethoscopeIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M5 3v5a4 4 0 0 0 8 0V3" />
    <Path d="M9 12v2a5 5 0 0 0 10 0v-2" />
    <Circle cx="19" cy="10" r="2" />
  </IconBase>
));

/** Analysis / bar chart */
export const ChartIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </IconBase>
));

/** Product / box */
export const BoxIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" />
    <Path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
  </IconBase>
));

/* ------------------------------------------------------------------
 * Attendance icons
 * ------------------------------------------------------------------ */

/** Attendance tab: location pin with a check mark */
export const AttendanceIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M12 21.5s-7-5.9-7-11.5a7 7 0 0 1 14 0c0 5.6-7 11.5-7 11.5z" />
    <Path d="M9 10.2l2.1 2.1 4-4" />
  </IconBase>
));

/** Refresh / reload */
export const RefreshIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M20 11a8 8 0 0 0-14.7-4.3L4 8.5" />
    <Path d="M4 3.5v5h5" />
    <Path d="M4 13a8 8 0 0 0 14.7 4.3l1.3-1.8" />
    <Path d="M20 20.5v-5h-5" />
  </IconBase>
));

/** Log in (arrow into a door) */
export const LoginIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <Path d="M10 17l5-5-5-5" />
    <Path d="M15 12H3" />
  </IconBase>
));

/** GPS crosshair */
export const TargetIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Circle cx="12" cy="12" r="7" />
    <Circle cx="12" cy="12" r="2.5" />
    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </IconBase>
));

/** Folded map */
export const MapIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z" />
    <Path d="M9 4v14M15 6v14" />
  </IconBase>
));

/** Payment / wallet */
export const WalletIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="3" y="6" width="18" height="14" rx="2.5" />
    <Path d="M3 10h18M16 15h2M6 6l9-3 1.5 3" />
  </IconBase>
));

/** Lightning bolt (quick actions) */
export const BoltIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M13 2L4.5 13.5H11L10 22l9-11.5h-6.5z" />
  </IconBase>
));

/** Light bulb (insights) */
export const BulbIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M9 18h6M10 21h4" />
    <Path d="M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.5 1.3 2.4h5c0-.9.5-1.7 1.3-2.4A6 6 0 0 0 12 3z" />
  </IconBase>
));

/** Percent sign */
export const PercentIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M19 5L5 19" />
    <Circle cx="7" cy="7" r="2.5" />
    <Circle cx="17" cy="17" r="2.5" />
  </IconBase>
));

/** Shopping cart (expense) */
export const CartIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M3 4h2.5l2 11h10l2-8H7" />
    <Circle cx="9" cy="19" r="1.4" />
    <Circle cx="17" cy="19" r="1.4" />
  </IconBase>
));

/** Hourglass (to collect / pending) */
export const HourglassIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M6 3h12M6 21h12" />
    <Path d="M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9" />
  </IconBase>
));

/** Camera-style rounded square (Instagram-like source) */
export const InstagramIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Rect x="4" y="4" width="16" height="16" rx="5" />
    <Circle cx="12" cy="12" r="3.6" />
    <Circle cx="16.8" cy="7.2" r="0.6" />
  </IconBase>
));

/** "f" glyph (Facebook-like source) */
export const FacebookIcon = memo((props: IconProps) => (
  <IconBase {...props}>
    <Path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6H14v-6h2.5l.5-3.5H14V8.5A.5.5 0 0 1 14 8z" />
  </IconBase>
));
