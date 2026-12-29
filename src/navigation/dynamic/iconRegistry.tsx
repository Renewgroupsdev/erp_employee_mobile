import React, { ComponentType, ReactNode } from 'react';
import {
  AttendanceIcon,
  BellIcon,
  BoxIcon,
  BuildingIcon,
  CalendarIcon,
  ChartIcon,
  CartIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  EyeIcon,
  GridIcon,
  HourglassIcon,
  HomeIcon,
  IconProps,
  IdCardIcon,
  MapIcon,
  PhoneIcon,
  ReceiptIcon,
  RefreshIcon,
  TargetIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from '../../shared/icons/Icons';
import { PlusIcon } from '../../features/leads/view/components/leadIcons';

/**
 * ICON REGISTRY
 * Every icon a tab is allowed to use.
 * Key = the "icon" value in a tab config.
 *
 * To add an icon: create it in shared/icons/Icons.tsx, then add one line here.
 */
export const ICON_REGISTRY: Record<string, ComponentType<IconProps>> = {
  home: HomeIcon,
  user: UserIcon,
  users: UsersIcon,
  attendance: AttendanceIcon,
  calendar: CalendarIcon,
  bell: BellIcon,
  grid: GridIcon,
  phone: PhoneIcon,
  target: TargetIcon,
  clock: ClockIcon,
  check: CheckIcon,
  box: BoxIcon,
  building: BuildingIcon,
  chart: ChartIcon,
  idCard: IdCardIcon,
  map: MapIcon,
  receipt: ReceiptIcon,
  refresh: RefreshIcon,
  repeat: RefreshIcon,
  plus: PlusIcon,
  eye: EyeIcon,
  edit: EditIcon,
  close: CloseIcon,
  cart: CartIcon,
  hourglass: HourglassIcon,
  wallet: WalletIcon,
};

/** Shown when the config names an icon that doesn't exist */
const FALLBACK_ICON = GridIcon;

export type TabBarIconRenderer = (props: {
  focused: boolean;
  color: string;
  size: number;
}) => ReactNode;

// One stable render function per icon key, so tabs never re-render for nothing
const rendererCache = new Map<string, TabBarIconRenderer>();

export const getTabBarIcon = (iconKey: string): TabBarIconRenderer => {
  const cached = rendererCache.get(iconKey);
  if (cached) {
    return cached;
  }

  const Icon = ICON_REGISTRY[iconKey] ?? FALLBACK_ICON;

  const renderer: TabBarIconRenderer = ({ focused, color, size }) => (
    <Icon color={color} size={size} strokeWidth={focused ? 2.2 : 1.8} />
  );

  rendererCache.set(iconKey, renderer);
  return renderer;
};
