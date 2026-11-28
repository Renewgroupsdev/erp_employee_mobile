import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { PhoneIcon } from '../../../../shared/icons/Icons';
import { TelecallerStats } from '../../../telecaller/model/telecaller.types';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';

/**
 * CALL_STATUS (header): a slim strip "Call status ........ ● Online".
 * Online = green, Offline = grey, no data yet = "—". Display only.
 * The source must return `{ callStatus: 'online' | 'offline' }` (TelecallerStats).
 */
const CallStatusWidget = ({ widget }: WidgetProps<'CALL_STATUS'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { data } = useSourceState<TelecallerStats>(widget.source);

  const status = data?.callStatus;
  const online = status === 'online';
  const label = status ? (online ? 'Online' : 'Offline') : '—';

  const pill = online
    ? { bg: colors.successSoft, fg: colors.successText, dot: colors.brandGreen }
    : { bg: colors.mutedChip, fg: colors.textSecondary, dot: colors.textSecondary };

  return (
    <View style={styles.strip} accessibilityLabel={`Call status: ${label}`}>
      <View style={styles.left}>
        <PhoneIcon color={colors.primarySoftText} size={16} strokeWidth={2.2} />
        <Text style={styles.title}>Call status</Text>
      </View>
      <View style={[styles.pill, { backgroundColor: pill.bg }]}>
        <View style={[styles.dot, { backgroundColor: pill.dot }]} />
        <Text style={[styles.pillText, { color: pill.fg }]}>{label}</Text>
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    strip: {
      marginTop: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
      paddingLeft: 12,
      paddingRight: 8,
      borderRadius: 14,
      backgroundColor: c.primarySoft,
    },
    left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 13.5, fontWeight: '700', color: c.primarySoftText },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
    pillText: { fontSize: 12.5, fontWeight: '800' },
  });

export default memo(CallStatusWidget);
