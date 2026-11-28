import React, { memo, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  BoxIcon,
  CalendarIcon,
  ReceiptIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from '../../../../shared/icons/Icons';
import { buildBranchInsights } from '../../../branchManager/model/insights';
import { withSampleData } from '../../../branchManager/model/sampleData';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { KpiCard, useGridColumns } from '../../../../shared/ui';
import { useSectionOpener } from '../../hooks/useSectionOpener';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { useDashboardContext } from '../../viewmodel/DashboardContext';

/**
 * BRANCH_INSIGHTS: the six KPI cards, in order: total collections, sales billed, new leads,
 * appointments, new customers, stock value.
 * The source must return `{ stats: BranchStats }` (BranchDashboardData). Numbers the API does
 * not send come from sample data while USE_SAMPLE_DASHBOARD_DATA is on (branchManager/model/sampleData.ts).
 * A card opens its SectionDetail screen when that section exists (same route + params as before).
 */
const BranchInsightsWidget = ({ widget }: WidgetProps<'BRANCH_INSIGHTS'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { reload } = useDashboardContext();
  const { data, loading, error } = useSourceState<BranchDashboardData>(widget.source);

  const columns = useGridColumns();
  const stats = useMemo(() => (data ? withSampleData(data.stats) : null), [data]);
  const insights = useMemo(() => (stats ? buildBranchInsights(stats) : null), [stats]);
  // Opens the detail screen of a section (undefined when the API did not send that section)
  const opener = useSectionOpener(data);

  if (!insights) {
    return error ? (
      <Pressable onPress={reload} style={styles.state}>
        <Text style={styles.errorText}>{error} Tap to retry.</Text>
      </Pressable>
    ) : loading ? (
      <View style={styles.state}>
        <ActivityIndicator color={colors.textSecondary} />
      </View>
    ) : null;
  }

  const { collection, billed, leads, appointments, customers, stock } = insights;

  return (
    <>
      <KpiCard
        title="Total collections"
        value={collection.value}
        caption={collection.caption}
        Icon={WalletIcon}
        tint="green"
        columns={columns}
        onPress={opener(collection.section)}
        accessibilityLabel={`Total collections ${collection.value}, ${collection.caption}`}
      />
      <KpiCard
        title="Sales billed"
        value={billed.value}
        caption={billed.caption}
        Icon={ReceiptIcon}
        tint="blue"
        columns={columns}
        onPress={opener(billed.section)}
        accessibilityLabel={`Sales billed ${billed.value}, ${billed.caption}`}
      />
      <KpiCard
        title="New leads"
        value={leads.value}
        caption={leads.caption}
        chip={leads.chip}
        Icon={UserIcon}
        tint="purple"
        columns={columns}
        accessibilityLabel={`New leads ${leads.value}, ${leads.caption}`}
      />
      <KpiCard
        title="Appointments"
        value={appointments.value}
        caption={appointments.caption}
        Icon={CalendarIcon}
        tint="orange"
        columns={columns}
        accessibilityLabel={`Appointments ${appointments.value}, ${appointments.caption}`}
      />
      <KpiCard
        title="New customers"
        value={customers.value}
        caption={customers.caption}
        Icon={UsersIcon}
        tint="primary"
        columns={columns}
        onPress={opener(customers.section)}
        accessibilityLabel={`New customers ${customers.value}, ${customers.caption}`}
      />
      <KpiCard
        title="Stock value"
        value={stock.value}
        caption={stock.caption}
        Icon={BoxIcon}
        tint="pink"
        columns={columns}
        onPress={opener(stock.section)}
        accessibilityLabel={`Stock value ${stock.value}, ${stock.caption}`}
      />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    state: { width: '100%', padding: 24, alignItems: 'center' },
    errorText: { color: c.error, textAlign: 'center' },
  });

export default memo(BranchInsightsWidget);
