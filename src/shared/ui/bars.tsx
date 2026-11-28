import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import useThemedStyles from '../../core/theme/useThemedStyles';

/* ---------------------------------------------------------------- ProgressBar */

interface ProgressBarProps {
  /** 0-100 (clamped) */
  percent: number;
  color: string;
  height?: number;
}

/** One slim bar filled to a percentage */
export const ProgressBar = memo(({ percent, color, height = 6 }: ProgressBarProps) => {
  const styles = useThemedStyles(makeStyles);
  const width = `${Math.min(100, Math.max(0, percent))}%` as `${number}%`;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]} accessibilityElementsHidden>
      <View style={{ width, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
});

/* ------------------------------------------------------------------- SplitBar */

export interface SplitSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface SplitBarProps {
  segments: readonly SplitSegment[];
  /** How a value is written in the legend (default: the plain number) */
  formatValue?: (value: number) => string;
  /** Legend text after the value: "label" (default) or nothing */
  showLegend?: boolean;
}

/** One slim bar split by value, with a small legend ("● 4 Available") */
export const SplitBar = memo(
  ({ segments, formatValue = String, showLegend = true }: SplitBarProps) => {
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.splitWrap}>
        <View style={styles.splitBar} accessibilityElementsHidden>
          {segments.map(
            seg =>
              seg.value > 0 && (
                <View
                  key={seg.key}
                  style={[styles.segment, { flexGrow: seg.value, backgroundColor: seg.color }]}
                />
              ),
          )}
        </View>
        {showLegend ? (
          <View style={styles.legend}>
            {segments.map(seg => (
              <View key={seg.key} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: seg.color }]} />
                <Text style={styles.legendText}>
                  <Text style={styles.legendValue}>{formatValue(seg.value)}</Text> {seg.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  },
);

/* --------------------------------------------------------------- SegmentedBar */

interface SegmentedBarProps {
  /** Number of blocks (default 10) */
  total?: number;
  /** How many blocks are filled */
  filled: number;
  color: string;
}

/** A row of blocks, the first `filled` of them colored (stock level, steps...) */
export const SegmentedBar = memo(({ total = 10, filled, color }: SegmentedBarProps) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.segmented} accessibilityElementsHidden>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[styles.block, i < filled ? { backgroundColor: color } : styles.blockEmpty]}
        />
      ))}
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    track: { width: '100%', backgroundColor: c.mutedChip, overflow: 'hidden' },

    splitWrap: { gap: 8 },
    splitBar: {
      flexDirection: 'row',
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
      gap: 2,
      backgroundColor: c.mutedChip,
    },
    segment: { flexBasis: 0 },
    legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11.5, color: c.textSecondary },
    legendValue: { fontWeight: '800', color: c.text },

    segmented: { flexDirection: 'row', gap: 2, height: 6 },
    block: { flex: 1, height: 6, borderRadius: 2 },
    blockEmpty: { backgroundColor: c.mutedChip },
  });
