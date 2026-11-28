import React, { memo, useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { SurfaceCard } from '../../../../shared/ui';
import {
  areaPath,
  buildLineChart,
  compactAmount,
  RevenueMode,
  RevenuePoint,
} from '../../model/chart';

const CHART_HEIGHT = 190;
const PAD = { left: 38, right: 22, top: 40, bottom: 30 };

interface Props {
  series: readonly RevenuePoint[];
  mode: RevenueMode;
  onModeChange: (mode: RevenueMode) => void;
}

/**
 * "Income by month" card: Income / Expense pills, one smooth line with a soft fill,
 * a dot per month, a value tooltip on the latest month and a highlighted last label.
 * Drawn with react-native-svg (already in the project). Colors come from the theme.
 */
const RevenueLineChart = ({ series, mode, onModeChange }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const chart = useMemo(
    () => (width > 0 ? buildLineChart(series, width, CHART_HEIGHT, PAD, mode) : null),
    [series, width, mode],
  );

  const income = mode === 'income';
  const lineColor = income ? colors.brandGreen : colors.error;
  const softColor = income ? colors.successSoft : colors.errorBackground;
  const line = chart ? (income ? chart.income : chart.expense) : null;
  const lastIndex = series.length - 1;
  const lastValue = lastIndex >= 0 ? (income ? series[lastIndex].income : series[lastIndex].expense) : 0;

  const tooltipText = compactAmount(lastValue, true);
  const tooltipW = tooltipText.length * 7.2 + 18;

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {income ? 'Income by month' : 'Expense by month'}
        </Text>
        <View style={styles.pills}>
          {(['income', 'expense'] as const).map(key => {
            const active = key === mode;
            const color = key === 'income' ? colors.brandGreen : colors.error;
            return (
              <Pressable
                key={key}
                onPress={() => onModeChange(key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.pill,
                  active ? { backgroundColor: color, borderColor: color } : styles.pillIdle,
                ]}
              >
                <View
                  style={[styles.pillDot, active ? styles.pillDotActive : { backgroundColor: color }]}
                />
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {key === 'income' ? 'Income' : 'Expense'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View onLayout={onLayout} style={styles.chartBox}>
        {series.length === 0 ? (
          <Text style={styles.empty}>No data for this period.</Text>
        ) : (
          chart &&
          line && (
            <Svg width={width} height={CHART_HEIGHT}>
              <Defs>
                <LinearGradient id="revenueArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={lineColor} stopOpacity={0.25} />
                  <Stop offset="1" stopColor={lineColor} stopOpacity={0} />
                </LinearGradient>
              </Defs>

              {/* Grid + y labels */}
              {chart.ticks.map(tick => (
                <React.Fragment key={tick.y}>
                  <Line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={tick.y}
                    y2={tick.y}
                    stroke={colors.border}
                    strokeWidth={1}
                    strokeDasharray={tick.value === 0 ? undefined : '3 4'}
                  />
                  <SvgText
                    x={PAD.left - 8}
                    y={tick.y + 3.5}
                    fontSize={10}
                    fontWeight="600"
                    fill={colors.textSecondary}
                    textAnchor="end"
                  >
                    {compactAmount(tick.value)}
                  </SvgText>
                </React.Fragment>
              ))}

              {/* X labels (the last one is a highlighted chip) */}
              {chart.labels.map((l, i) => {
                const isLast = i === lastIndex;
                const chipW = l.label.length * 6 + 16;
                return (
                  <React.Fragment key={`${l.label}-${l.x}`}>
                    {isLast && (
                      <Rect
                        x={l.x - chipW / 2}
                        y={CHART_HEIGHT - 24}
                        width={chipW}
                        height={20}
                        rx={10}
                        fill={softColor}
                      />
                    )}
                    <SvgText
                      x={l.x}
                      y={CHART_HEIGHT - 10}
                      fontSize={10}
                      fontWeight={isLast ? '800' : '600'}
                      fill={isLast ? lineColor : colors.textSecondary}
                      textAnchor="middle"
                    >
                      {l.label}
                    </SvgText>
                  </React.Fragment>
                );
              })}

              {/* Soft fill + line */}
              <Path d={areaPath(line.points, chart.baseY)} fill="url(#revenueArea)" />
              <Path
                d={line.path}
                stroke={lineColor}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />

              {/* Dot per month; drop line + tooltip on the latest */}
              {line.points.map((p, i) =>
                i === lastIndex ? null : (
                  <Circle
                    key={`dot-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill={colors.card}
                    stroke={lineColor}
                    strokeWidth={2}
                  />
                ),
              )}
              {lastIndex >= 0 && (
                <>
                  <Line
                    x1={line.points[lastIndex].x}
                    x2={line.points[lastIndex].x}
                    y1={line.points[lastIndex].y}
                    y2={chart.baseY}
                    stroke={lineColor}
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    opacity={0.6}
                  />
                  <Circle
                    cx={line.points[lastIndex].x}
                    cy={line.points[lastIndex].y}
                    r={6}
                    fill={colors.card}
                    stroke={lineColor}
                    strokeWidth={3}
                  />
                  <Rect
                    x={Math.min(
                      Math.max(line.points[lastIndex].x - tooltipW / 2, 2),
                      width - tooltipW - 2,
                    )}
                    y={Math.max(line.points[lastIndex].y - 36, 2)}
                    width={tooltipW}
                    height={22}
                    rx={8}
                    fill={lineColor}
                  />
                  <SvgText
                    x={Math.min(
                      Math.max(line.points[lastIndex].x, tooltipW / 2 + 2),
                      width - tooltipW / 2 - 2,
                    )}
                    y={Math.max(line.points[lastIndex].y - 36, 2) + 15}
                    fontSize={11}
                    fontWeight="800"
                    fill="#FFFFFF"
                    textAnchor="middle"
                  >
                    {tooltipText}
                  </SvgText>
                </>
              )}
            </Svg>
          )
        )}
      </View>
    </SurfaceCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    // overrides of the shared SurfaceCard
    card: { paddingBottom: 6, gap: 6 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    title: { flexShrink: 1, fontSize: 14, fontWeight: '800', color: c.text },
    pills: { flexDirection: 'row', gap: 6 },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
    },
    pillIdle: { backgroundColor: c.card, borderColor: c.border },
    pillDot: { width: 7, height: 7, borderRadius: 4 },
    pillDotActive: { backgroundColor: '#FFFFFF' },
    pillText: { fontSize: 12, fontWeight: '700', color: c.text },
    pillTextActive: { color: '#FFFFFF' },
    chartBox: { width: '100%', minHeight: CHART_HEIGHT },
    empty: { paddingVertical: 70, textAlign: 'center', color: c.textSecondary, fontSize: 14 },
  });

export default memo(RevenueLineChart);
