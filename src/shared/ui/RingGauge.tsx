import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ThemeColors } from '../../core/theme/colors';
import useThemedStyles from '../../core/theme/useThemedStyles';

interface Props {
  /** 0-100 (clamped) */
  percent: number;
  color: string;
  trackColor: string;
  size?: number;
  strokeWidth?: number;
  /** Big text in the middle, e.g. "100%" */
  centerValue: string;
  /** Small UPPERCASE text under it, e.g. "ANSWERED" */
  centerLabel?: string;
}

/** Circular gauge with text in the middle (answer rate, completion...) */
const RingGauge = ({
  percent,
  color,
  trackColor,
  size = 108,
  strokeWidth = 11,
  centerValue,
  centerLabel,
}: Props) => {
  const styles = useThemedStyles(makeStyles);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, percent)) / 100;
  const half = size / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={half} cy={half} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={half}
          cy={half}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress)}
          // start at 12 o'clock
          transform={`rotate(-90 ${half} ${half})`}
        />
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {centerValue}
        </Text>
        {centerLabel ? (
          <Text style={styles.label} numberOfLines={1}>
            {centerLabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    center: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    value: { fontSize: 22, fontWeight: '800', color: c.text, letterSpacing: -0.5 },
    label: { fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6, color: c.textSecondary },
  });

export default memo(RingGauge);
