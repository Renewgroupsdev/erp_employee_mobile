import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';

export interface DonutSlice {
  key: string;
  value: number;
  color: string;
  /** Text drawn on the slice (e.g. "62.1%"); hidden when the slice is too small */
  label: string;
}

interface Props {
  slices: readonly DonutSlice[];
  size?: number;
  strokeWidth?: number;
  centerValue: string;
  centerLabel: string;
}

/** Slices smaller than this share of the ring get no label (it would not fit) */
const MIN_LABEL_SHARE = 0.08;

/**
 * Donut chart with a label on each slice and a total in the middle.
 * Drawn with react-native-svg: one stroked circle per slice (dash segments).
 */
const DonutChart = ({ slices, size = 132, strokeWidth = 28, centerValue, centerLabel }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let offset = 0;
  const arcs = slices.map(slice => {
    const share = total > 0 ? slice.value / total : 0;
    const length = share * circumference;
    const arc = { slice, share, length, start: offset };
    offset += length;
    return arc;
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {/* Track (shows if there is no data) */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.mutedChip}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {arcs.map(({ slice, length, start }) => (
          <Circle
            key={slice.key}
            cx={center}
            cy={center}
            r={radius}
            stroke={slice.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${length} ${circumference - length}`}
            strokeDashoffset={-start}
            // start at 12 o'clock
            transform={`rotate(-90 ${center} ${center})`}
          />
        ))}
        {/* Slice labels, at the middle of each slice */}
        {arcs.map(({ slice, share, length, start }) => {
          if (share < MIN_LABEL_SHARE) {
            return null;
          }
          const angle = ((start + length / 2) / circumference) * 2 * Math.PI - Math.PI / 2;
          return (
            <SvgText
              key={`label-${slice.key}`}
              x={center + radius * Math.cos(angle)}
              y={center + radius * Math.sin(angle) + 3.5}
              fontSize={10}
              fontWeight="800"
              fill="#FFFFFF"
              textAnchor="middle"
            >
              {slice.label}
            </SvgText>
          );
        })}
      </Svg>

      {/* Center */}
      <View style={styles.centerWrap} pointerEvents="none">
        <View style={[styles.center, { width: size - strokeWidth * 2 + 4 }]}>
          <Text style={styles.centerValue} numberOfLines={1} adjustsFontSizeToFit>
            {centerValue}
          </Text>
          <Text style={styles.centerLabel} numberOfLines={1}>
            {centerLabel}
          </Text>
        </View>
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    centerWrap: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    center: {
      aspectRatio: 1,
      borderRadius: 999,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 6,
    },
    centerValue: { fontSize: 22, fontWeight: '800', color: c.text, letterSpacing: -0.4 },
    centerLabel: { fontSize: 9.5, fontWeight: '600', color: c.textSecondary, marginTop: 1 },
  });

export default memo(DonutChart);
