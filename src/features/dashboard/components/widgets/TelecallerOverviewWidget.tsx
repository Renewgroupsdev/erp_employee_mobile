import React, { memo, useCallback, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { TelecallerMetric, TelecallerStats } from '../../../telecaller/model/telecaller.types';
import {
  buildTelecallerMetrics,
  buildWorkMetrics,
} from '../../../telecaller/model/telecaller.utils';
import MetricCard from '../../../telecaller/view/components/MetricCard';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { useDashboardContext } from '../../viewmodel/DashboardContext';
import { showComingSoon } from '../../utils/comingSoon';

/** Which tiles each group shows, and how many per row */
const GROUPS = {
  day: { build: buildTelecallerMetrics, columns: 3 },
  work: { build: buildWorkMetrics, columns: 2 },
} as const;

/**
 * TELECALLER_OVERVIEW: small metric tiles from the widget's data source
 * (group "day" = My day, 3 per row; group "work" = My work, 2 per row).
 * The source must return TelecallerStats. Has its own loading and error state.
 * Taps are placeholders until the detail screens exist.
 */
const TelecallerOverviewWidget = ({ widget }: WidgetProps<'TELECALLER_OVERVIEW'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { reload } = useDashboardContext();
  const { data, loading, error } = useSourceState<TelecallerStats>(widget.source);

  const { build, columns } = GROUPS[widget.settings.group];
  const metrics = useMemo(() => (data ? build(data) : []), [data, build]);
  // Empty slots keep the last row's tiles the same size as the others
  const fillers = metrics.length > 0 ? (columns - (metrics.length % columns)) % columns : 0;

  const openMetric = useCallback((metric: TelecallerMetric) => showComingSoon(metric.label), []);

  return (
    <>
      {error && !data && (
        <Pressable onPress={reload} style={styles.state}>
          <Text style={styles.errorText}>{error} Tap to retry.</Text>
        </Pressable>
      )}
      {loading && !data && !error && (
        <View style={styles.state}>
          <ActivityIndicator color={colors.textSecondary} />
        </View>
      )}
      {metrics.map(metric => (
        <MetricCard key={metric.key} metric={metric} onPress={openMetric} columns={columns} />
      ))}
      {Array.from({ length: fillers }, (_, i) => (
        <View key={`filler-${i}`} style={columns === 2 ? styles.fillerTwo : styles.fillerThree} />
      ))}
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    state: { width: '100%', padding: 24, alignItems: 'center' },
    errorText: { color: c.error, textAlign: 'center' },
    fillerTwo: { flexBasis: '47%', flexGrow: 1 },
    fillerThree: { flexBasis: '30%', flexGrow: 1 },
  });

export default memo(TelecallerOverviewWidget);
