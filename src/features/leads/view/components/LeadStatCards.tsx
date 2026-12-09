import React, { memo } from 'react';

import { AlertIcon, ClockIcon, PhoneIcon, RefreshIcon, UsersIcon } from '../../../../shared/icons/Icons';
import StatCardsRow, { StatCardItem } from '../../../../shared/ui/StatCardsRow';
import { LeadStats } from '../../model/leads.types';

/** The five cards at the top of Lead Management */
const LeadStatCards = ({ stats }: { stats: LeadStats | null }) => {
  const n = (v?: number) => (v === undefined ? '-' : `${v}`);
  const cards: StatCardItem[] = [
    { key: 'total', label: 'TOTAL LEADS', value: n(stats?.total), hint: 'Visible to you', tint: 'primary', Icon: UsersIcon },
    { key: 'today', label: 'FOLLOW-UPS TODAY', value: n(stats?.followUpsToday), hint: 'Due today', tint: 'blue', Icon: RefreshIcon },
    { key: 'overdue', label: 'OVERDUE', value: n(stats?.overdue), hint: 'Missed follow-ups', tint: 'orange', Icon: AlertIcon },
    { key: 'never', label: 'NOT CONTACTED', value: n(stats?.notContacted), hint: 'Never called', tint: 'green', Icon: PhoneIcon },
    { key: 'rate', label: 'CONVERSION RATE', value: stats ? `${stats.conversionRate}%` : '-', hint: 'Converted leads', tint: 'purple', Icon: ClockIcon },
  ];
  return <StatCardsRow cards={cards} />;
};

export default memo(LeadStatCards);
