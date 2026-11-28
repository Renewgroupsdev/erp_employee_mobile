import React, { ComponentType, memo, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  FacebookIcon,
  GridIcon,
  IconProps,
  InstagramIcon,
  RefreshIcon,
  TargetIcon,
} from '../../../../shared/icons/Icons';
import { formatPercent, LeadSourceSummary } from '../../../branchManager/model/leadSources';
import { LinkPill, SectionCard } from '../../../../shared/ui';
import DonutChart from './DonutChart';

/** Below this width the donut sits above the list instead of beside it */
const STACK_BELOW = 340;

interface Props {
  summary: LeadSourceSummary;
  /** e.g. 3.4 -> chip "3.4% converted"; null = no chip */
  convertedPercent: number | null;
  onViewDetails: () => void;
}

const sourceIcon = (name: string): ComponentType<IconProps> => {
  const n = name.toLowerCase();
  if (n.includes('instagram')) return InstagramIcon;
  if (n.includes('facebook')) return FacebookIcon;
  return TargetIcon;
};

/**
 * "Lead sources" card: donut with each source's share + total leads in the middle,
 * the ranked list with counts, percentages and bars, and a "View details" button.
 * Colors come from the theme.
 */
const LeadSourcesCard = ({ summary, convertedPercent, onViewDetails }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();

  const palette = useMemo(
    () => [
      colors.tintBlue,
      colors.tintPurple,
      colors.primary,
      colors.tintOrange,
      colors.brandGreen,
      colors.tintPink,
    ],
    [colors],
  );
  const colorAt = (i: number) => palette[i % palette.length];

  const slices = useMemo(
    () =>
      summary.rows.map((row, i) => ({
        key: row.key,
        value: row.count,
        color: palette[i % palette.length],
        label: formatPercent(row.percent),
      })),
    [summary.rows, palette],
  );

  return (
    <SectionCard
      Icon={GridIcon}
      tint="primary"
      title="Lead sources"
      subtitle="Total leads by source"
      right={
        <LinkPill
          label="View details"
          onPress={onViewDetails}
          accessibilityLabel="View lead source details"
        />
      }
    >
      {summary.total === 0 ? (
        <Text style={styles.empty}>No leads yet.</Text>
      ) : (
        <View style={[styles.body, width < STACK_BELOW && styles.bodyStacked]}>
          <View style={styles.donutCol}>
            <DonutChart
              slices={slices}
              centerValue={`${summary.total}`}
              centerLabel="Total leads"
            />
            {convertedPercent !== null ? (
              <View style={styles.converted}>
                <RefreshIcon color={colors.successText} size={12} strokeWidth={2.4} />
                <Text style={styles.convertedText}>{formatPercent(convertedPercent)} converted</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.list}>
            {summary.rows.map((row, i) => {
              const Icon = sourceIcon(row.name);
              const color = colorAt(i);
              return (
                <View
                  key={row.key}
                  accessible
                  accessibilityLabel={`${row.name}: ${row.count} leads, ${formatPercent(row.percent)}`}
                  style={styles.row}
                >
                  <View style={styles.rowTop}>
                    <View style={[styles.sourceIcon, { backgroundColor: color }]}>
                      <Icon color="#FFFFFF" size={14} strokeWidth={2} />
                    </View>
                    <Text style={styles.sourceName} numberOfLines={1}>
                      {row.name}
                    </Text>
                    <Text style={styles.count}>{row.count}</Text>
                    <Text style={[styles.percent, { color }]}>{formatPercent(row.percent)}</Text>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[styles.fill, { backgroundColor: color, width: `${row.percent}%` }]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </SectionCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    empty: { paddingVertical: 28, textAlign: 'center', color: c.textSecondary, fontSize: 14 },
    body: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    bodyStacked: { flexDirection: 'column', alignItems: 'stretch' },
    donutCol: { alignItems: 'center', gap: 10 },
    converted: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: c.successSoft,
    },
    convertedText: { fontSize: 11, fontWeight: '800', color: c.successText },
    list: { flex: 1, minWidth: 0, gap: 14 },
    row: { gap: 6 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sourceIcon: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sourceName: { flex: 1, fontSize: 13, fontWeight: '700', color: c.text },
    count: { fontSize: 13, fontWeight: '800', color: c.text },
    percent: { minWidth: 40, textAlign: 'right', fontSize: 11.5, fontWeight: '800' },
    track: { height: 5, borderRadius: 3, backgroundColor: c.mutedChip, overflow: 'hidden' },
    fill: { height: 5, borderRadius: 3 },
  });

export default memo(LeadSourcesCard);
