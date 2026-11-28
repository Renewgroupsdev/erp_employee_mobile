import { ComponentType } from 'react';

import {
  BoxIcon,
  IconProps,
  ReceiptIcon,
  StethoscopeIcon,
  UsersIcon,
  WalkInIcon,
  WalletIcon,
} from '../../../../shared/icons/Icons';
import { DetailIconName } from '../../model/branchManager.types';

/** Icon of each detail section (used by the section detail screen) */
export const SECTION_ICONS: Record<DetailIconName, ComponentType<IconProps>> = {
  attendance: UsersIcon,
  walkIn: WalkInIcon,
  bill: ReceiptIcon,
  treatment: StethoscopeIcon,
  product: BoxIcon,
  payment: WalletIcon,
};
