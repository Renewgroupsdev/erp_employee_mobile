import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ClockIcon } from '../../../../shared/icons/Icons';
import { cardShadow } from '../../../branchManager/view/components/styleUtils';
import { groupByDay } from '../../model/attendance.utils';

import HistoryRow from './HistoryRow';

interface Props {
  groups: ReturnType<typeof groupByDay>;
}

/** Short timeline of logins, attendance and logouts, grouped by day (not scrollable itself) */
const HistoryList = ({ groups }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  if (groups.length === 0) {
    return (
      <View style={[styles.card, styles.empty]}>
        <View style={styles.emptyIcon}>
          <ClockIcon color={colors.primarySoftText} size={26} />
        </View>
        <Text style={styles.emptyTitle}>No history yet</Text>
        <Text style={styles.emptyText}>Your logins and attendance will show up here.</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      {groups.map(group => (
        <View key={group.key} style={styles.group}>
          <Text style={styles.day}>{group.title}</Text>
          {group.data.map((event, index) => (
            <HistoryRow key={event.id} event={event} last={index === group.data.length - 1} />
          ))}
        </View>
      ))}
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 22,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      ...cardShadow(c, isDark, false),
    },
    group: { paddingVertical: 10 },
    day: {
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: c.textSecondary,
      textTransform: 'uppercase',
      marginBottom: 10,
    },
    empty: { alignItems: 'center', paddingVertical: 26 },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: c.text },
    emptyText: { fontSize: 13, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
  });

export default memo(HistoryList);
