import React, { ComponentType, memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ClockIcon, IconProps, PhoneIcon } from '../../../../shared/icons/Icons';
import { getTint, LinkPill, RingGauge, SectionCard, SplitBar, Tint } from '../../../../shared/ui';
import { buildCallCenter } from '../../../branchManager/model/callCenter';
import { withSampleData } from '../../../branchManager/model/sampleData';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { showComingSoon } from '../../utils/comingSoon';

/** Below this width the ring sits above the stat rows instead of beside them */
const STACK_BELOW = 340;

interface RowProps {
  Icon: ComponentType<IconProps>;
  tint: Tint;
  value: string;
  label: string;
  /** Color of the value (e.g. red for missed calls) */
  valueColor?: string;
}

/** One stat row: solid icon badge, value, label, on a pastel tint */
const StatRow = memo(({ Icon, tint, value, label, valueColor }: RowProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);

  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      style={[styles.statRow, { backgroundColor: t.tile, borderColor: t.bg }]}
    >
      <View style={[styles.statIcon, { backgroundColor: t.fg }]}>
        <Icon color="#FFFFFF" size={15} strokeWidth={2.2} />
      </View>
      <Text style={[styles.statValue, valueColor ? { color: valueColor } : null]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
});

/**
 * CALL_CENTER: answer-rate ring, calls / missed / average talk time, and the live team bar.
 * Shown only when the API sends `callCenter` (sample data while USE_SAMPLE_DASHBOARD_DATA is on).
 * "Call center" has no screen yet: it shows "coming soon".
 */
const CallCenterWidget = ({ widget }: WidgetProps<'CALL_CENTER'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const { data } = useSourceState<BranchDashboardData>(widget.source);

  const view = useMemo(() => {
    const stats = data ? withSampleData(data.stats) : null;
    return stats?.callCenter ? buildCallCenter(stats.callCenter) : null;
  }, [data]);
  const openCallCenter = useCallback(() => showComingSoon('Call center'), []);

  // No call center data: the whole section is hidden
  if (!view) {
    return null;
  }

  const stacked = width < STACK_BELOW;
  const { team } = view;

  return (
    <SectionCard
      Icon={PhoneIcon}
      tint="purple"
      title="Call Center"
      subtitle="Calls, answer rate and telecaller performance"
      right={<LinkPill label="Call center" onPress={openCallCenter} />}
    >
      <View style={[styles.top, stacked && styles.topStacked]}>
        <View style={styles.gaugeBox}>
          <RingGauge
            percent={view.answerRate}
            color={colors.brandGreen}
            trackColor={colors.successSoft}
            centerValue={view.rateLabel}
            centerLabel="ANSWERED"
          />
          <Text style={styles.gaugeCaption}>{view.answeredCaption}</Text>
        </View>

        <View style={styles.stats}>
          <StatRow Icon={PhoneIcon} tint="purple" value={view.calls} label="Calls" />
          <StatRow
            Icon={PhoneIcon}
            tint="orange"
            value={view.missed}
            label="Missed"
            valueColor={Number(view.missed) > 0 ? colors.error : undefined}
          />
          <StatRow Icon={ClockIcon} tint="green" value={view.avgTalk} label="Avg talk time" />
        </View>
      </View>

      <View style={styles.team} accessible accessibilityLabel={`Live team, ${team.online} of ${team.total} online`}>
        <View style={styles.teamHead}>
          <View style={styles.liveDot} />
          <Text style={styles.teamTitle}>Live team</Text>
          <Text style={styles.teamOnline}>
            <Text style={styles.teamOnlineValue}>{team.online}</Text> of {team.total} online
          </Text>
        </View>
        <SplitBar
          segments={[
            { key: 'available', label: 'Available', value: team.available, color: colors.brandGreen },
            { key: 'offline', label: 'Offline', value: team.offline, color: colors.error },
            { key: 'away', label: 'Away', value: team.away, color: colors.textSecondary },
          ]}
        />
      </View>
    </SectionCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'stretch', gap: 12 },
    topStacked: { flexDirection: 'column', alignItems: 'center' },
    gaugeBox: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 10,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.successSoft,
    },
    gaugeCaption: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    stats: { flex: 1, alignSelf: 'stretch', gap: 8, justifyContent: 'center' },
    statRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 8,
      paddingHorizontal: 9,
      borderRadius: 12,
      borderWidth: 1,
    },
    statIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
    statValue: { fontSize: 17, fontWeight: '800', color: c.text },
    statLabel: { flex: 1, fontSize: 11, fontWeight: '600', color: c.textSecondary },
    team: {
      gap: 10,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.subtleBackground,
    },
    teamHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: c.brandGreen },
    teamTitle: {
      flex: 1,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.7,
      color: c.text,
      textTransform: 'uppercase',
    },
    teamOnline: { fontSize: 11.5, color: c.textSecondary },
    teamOnlineValue: { fontWeight: '800', color: c.text },
  });

export default memo(CallCenterWidget);
