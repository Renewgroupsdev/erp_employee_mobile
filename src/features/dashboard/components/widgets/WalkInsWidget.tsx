import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import {
  GridIcon,
  RefreshIcon,
  UsersIcon,
  WalkInIcon,
  WalletIcon,
} from '../../../../shared/icons/Icons';
import { MetricTile, Pill, ProgressBar, SectionCard, SplitBar } from '../../../../shared/ui';
import { withSampleData } from '../../../branchManager/model/sampleData';
import { buildWalkIns } from '../../../branchManager/model/walkIns';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { useSectionOpener } from '../../hooks/useSectionOpener';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';

/**
 * WALKIN_SUMMARY: "Walk-in customers today": total, converted (with a progress bar),
 * payment received, and the new vs regular split.
 * Total / new / regular come from the dashboard API; converted and payment are optional
 * (sample data while USE_SAMPLE_DASHBOARD_DATA is on, "—" otherwise).
 */
const WalkInsWidget = ({ widget }: WidgetProps<'WALKIN_SUMMARY'>) => {
  const { colors } = useAppThemeContext();
  const { data } = useSourceState<BranchDashboardData>(widget.source);
  const opener = useSectionOpener(data);

  const view = useMemo(() => (data ? buildWalkIns(withSampleData(data.stats)) : null), [data]);
  if (!view) {
    return null;
  }

  return (
    <SectionCard
      Icon={WalkInIcon}
      tint="purple"
      title="Walk-in customers today"
      subtitle="Who came in without a booking, and how many became customers"
      right={<Pill label={`${view.total}`} tone="purple" />}
    >
      <View style={styles.grid}>
        <MetricTile
          Icon={UsersIcon}
          tint="blue"
          label="Total walk-ins"
          value={`${view.total}`}
          caption={view.totalCaption}
          onPress={opener(view.sections.total)}
        />
        <MetricTile
          Icon={RefreshIcon}
          tint="green"
          label="Converted"
          value={view.converted.value}
          caption={view.converted.caption}
        >
          <ProgressBar percent={view.converted.percent} color={colors.brandGreen} />
        </MetricTile>
        <MetricTile
          Icon={WalletIcon}
          tint="orange"
          label="Payment received"
          value={view.payment.value}
          caption={view.payment.caption}
          onPress={opener(view.sections.payment)}
        />
        <MetricTile
          Icon={GridIcon}
          tint="purple"
          label="New vs regular"
          value={`${view.split.newPercent}% new`}
        >
          <SplitBar
            formatValue={v => `${v}%`}
            segments={[
              { key: 'new', label: 'New', value: view.split.newPercent, color: colors.tintBlue },
              {
                key: 'regular',
                label: 'Regular',
                value: view.split.regularPercent,
                color: colors.tintPurple,
              },
            ]}
          />
        </MetricTile>
      </View>
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});

export default memo(WalkInsWidget);
