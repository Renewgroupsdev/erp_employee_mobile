import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ChevronRightIcon } from '../../../../shared/icons/Icons';
import { TelecallerStats } from '../../../telecaller/model/telecaller.types';
import { buildTaskRows } from '../../../telecaller/model/telecaller.utils';
import { SurfaceCard } from '../../../../shared/ui';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { showComingSoon } from '../../utils/comingSoon';

/**
 * TASK_LIST: a card with the first few tasks (name + date) and a "View all" button.
 * The full list screen does not exist yet: View all shows "coming soon".
 */
const TaskListWidget = ({ widget }: WidgetProps<'TASK_LIST'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { data } = useSourceState<TelecallerStats>(widget.source);

  const { maxItems, viewAllLabel = 'View all' } = widget.settings;
  const rows = useMemo(() => (data ? buildTaskRows(data.tasks, maxItems) : []), [data, maxItems]);

  const openAll = useCallback(() => showComingSoon('Tasks'), []);

  // Nothing to show until the data is here (the metric widgets show the loader)
  if (!data) {
    return null;
  }

  return (
    <SurfaceCard style={styles.card}>
      {rows.length === 0 ? (
        <Text style={styles.empty}>No tasks added yet.</Text>
      ) : (
        rows.map(row => (
          <View key={row.id} style={styles.row}>
            <View style={styles.dot} />
            <Text style={styles.name} numberOfLines={1}>
              {row.name}
            </Text>
            <Text style={styles.date}>{row.date}</Text>
          </View>
        ))
      )}

      <Pressable
        onPress={openAll}
        accessibilityRole="button"
        accessibilityLabel={viewAllLabel}
        style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}
      >
        <Text style={styles.viewAllText}>{viewAllLabel}</Text>
        <ChevronRightIcon color={colors.primarySoftText} size={16} strokeWidth={2.4} />
      </Pressable>
    </SurfaceCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    // override of the shared SurfaceCard (rows carry their own vertical padding)
    card: { paddingTop: 4, paddingBottom: 12, gap: 0 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 13,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.brandGreen },
    name: { flex: 1, fontSize: 14, fontWeight: '700', color: c.text },
    date: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    empty: { paddingVertical: 20, textAlign: 'center', fontSize: 14, color: c.textSecondary },
    viewAll: {
      marginTop: 12,
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
    },
    pressed: { opacity: 0.85 },
    viewAllText: { fontSize: 13.5, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(TaskListWidget);
