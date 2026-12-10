import React, { ComponentType, memo } from 'react';

import { StatItem } from '../../../../core/api';
import { AlertIcon, CheckIcon, IconProps, TargetIcon } from '../../../../shared/icons/Icons';
import StatCardsRow, { StatCardItem } from '../../../../shared/ui/StatCardsRow';
import { Tint } from '../../../../shared/ui/tint';
import { PlusIcon } from './leadIcons';

const ICONS: Record<string, ComponentType<IconProps>> = {
  target: TargetIcon,
  plus: PlusIcon,
  check: CheckIcon,
  alert: AlertIcon,
};

const TONES: Record<string, Tint> = {
  blue: 'blue',
  green: 'green',
  purple: 'purple',
  red: 'pink',
  orange: 'orange',
};

/** Stat cards of Lead Management, drawn straight from data.stats of the list response */
const LeadStatCards = ({ stats }: { stats: StatItem[] }) => {
  if (!stats.length) {
    return null;
  }
  const cards: StatCardItem[] = stats.map(s => ({
    key: s.key,
    label: s.label.toUpperCase(),
    value: String(s.value),
    hint: s.key === 'total' ? 'Visible to you' : 'Leads',
    tint: TONES[s.tone ?? ''] ?? 'primary',
    Icon: ICONS[s.icon ?? ''] ?? TargetIcon,
  }));
  return <StatCardsRow cards={cards} />;
};

export default memo(LeadStatCards);
