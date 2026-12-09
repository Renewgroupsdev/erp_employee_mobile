import React, { ComponentType, memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatCoordinate, placeSubtitle, placeTitle } from '../../../../core/location';
import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  AttendanceIcon,
  IconProps,
  LoginIcon,
  LogoutIcon,
  WarningIcon,
} from '../../../../shared/icons/Icons';
import { AttendanceEvent, AttendanceEventType } from '../../model/attendance.types';
import { EVENT_LABELS, formatTime } from '../../model/attendance.utils';

interface Look {
  Icon: ComponentType<IconProps>;
  fg: string;
  bg: string;
}

const eventLook = (c: ThemeColors): Record<AttendanceEventType, Look> => ({
  login: { Icon: LoginIcon, fg: c.tintBlue, bg: c.tintBlueBg },
  check_in: { Icon: AttendanceIcon, fg: c.successText, bg: c.successSoft },
  check_out: { Icon: LogoutIcon, fg: c.tintOrange, bg: c.tintOrangeBg },
  logout: { Icon: LogoutIcon, fg: c.tintPurple, bg: c.tintPurpleBg },
  auto_logout: { Icon: WarningIcon, fg: c.error, bg: c.errorBackground },
});

interface Props {
  event: AttendanceEvent;
  /** Last row of its day: hides the timeline line below it */
  last: boolean;
}

/** One timeline row (icon rail + label, time, place, coordinates) */
const HistoryRow = ({ event, last }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const look = useMemo(() => eventLook(colors)[event.type], [colors, event.type]);

  const { Icon } = look;
  const title = placeTitle(event.place);
  const subtitle = placeSubtitle(event.place);
  const hasCoords = event.latitude !== null && event.longitude !== null;

  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.railIcon, { backgroundColor: look.bg }]}>
          <Icon color={look.fg} size={16} strokeWidth={2.2} />
        </View>
        {!last && <View style={styles.railLine} />}
      </View>

      <View style={[styles.content, !last && styles.contentSpaced]}>
        <View style={styles.titleRow}>
          <Text style={[styles.label, { color: look.fg }]} numberOfLines={1}>
            {EVENT_LABELS[event.type]}
          </Text>
          <Text style={styles.time}>{formatTime(event.at)}</Text>
        </View>

        {event.mocked ? (
          <View style={styles.mockTag}>
            <Text style={styles.mockTagText}>FAKE GPS</Text>
          </View>
        ) : null}

        {hasCoords ? (
          <>
            <Text style={styles.place} numberOfLines={1}>
              {title ?? 'Looking up address…'}
            </Text>
            {subtitle ? (
              <Text style={styles.city} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
            <Text style={styles.coords}>
              {formatCoordinate(event.latitude as number)}, {formatCoordinate(event.longitude as number)}
              {event.accuracy !== null ? `  ·  ±${Math.round(event.accuracy)} m` : ''}
            </Text>
          </>
        ) : (
          <Text style={styles.city}>Location not available</Text>
        )}
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 12 },
    rail: { alignItems: 'center', width: 32 },
    railIcon: {
      width: 32,
      height: 32,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    railLine: { flex: 1, width: 2, borderRadius: 1, backgroundColor: c.border, marginVertical: 4 },
    content: { flex: 1, paddingTop: 2 },
    contentSpaced: { paddingBottom: 16 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { flex: 1, fontSize: 14, fontWeight: '700' },
    time: {
      fontSize: 12,
      fontWeight: '700',
      color: c.text,
      backgroundColor: c.subtleBackground,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      overflow: 'hidden',
    },
    mockTag: {
      alignSelf: 'flex-start',
      marginTop: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      backgroundColor: c.errorBackground,
    },
    mockTagText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6, color: c.error },
    place: { fontSize: 13.5, fontWeight: '600', color: c.text, marginTop: 4 },
    city: { fontSize: 12.5, color: c.textSecondary, marginTop: 1 },
    coords: { fontSize: 11, color: c.textSecondary, marginTop: 3, fontVariant: ['tabular-nums'] },
  });

export default memo(HistoryRow);
