import React, { ComponentType, memo } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  CartIcon,
  HourglassIcon,
  IconProps,
  PercentIcon,
  WalletIcon,
} from '../../../../shared/icons/Icons';
import { StatCard } from '../../../../shared/ui';
import { TelecallerMetric, TelecallerMetricKey } from '../../../telecaller/model/telecaller.types';

const ICONS: Partial<Record<TelecallerMetricKey, ComponentType<IconProps>>> = {
  totalIncome: WalletIcon,
  totalExpense: CartIcon,
  profitMargin: PercentIcon,
  toCollect: HourglassIcon,
};

interface Props {
  metrics: readonly TelecallerMetric[];
}

/** The four revenue stat cards, two per row (the reusable StatCard, one per metric) */
const RevenueStatCards = ({ metrics }: Props) => (
  <View style={styles.grid}>
    {metrics.map(metric => (
      <StatCard
        key={metric.key}
        label={metric.label}
        value={metric.value}
        caption={metric.caption}
        Icon={ICONS[metric.key] ?? WalletIcon}
        tint={metric.tint}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});

export default memo(RevenueStatCards);
