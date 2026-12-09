import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatCoordinate, formatDistance, placeSubtitle, placeTitle } from '../../../../core/location';
import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { SECURITY_ISSUES } from '../../../../core/security/deviceSecurity';
import {
  AttendanceIcon,
  CheckIcon,
  LocationIcon,
  RefreshIcon,
  ShieldIcon,
  TargetIcon,
  WarningIcon,
} from '../../../../shared/icons/Icons';
import { cardShadow } from '../../../dashboard/components/common/styleUtils';
import { formatDuration, formatTime } from '../../model/attendance.utils';
import { AttendanceViewModel } from '../../viewmodel/useAttendanceViewModel';

interface Props {
  vm: AttendanceViewModel;
}

/**
 * Main card. One of four states:
 *   location problem  ->  explain + fix button
 *   locating          ->  spinner
 *   not marked        ->  "You're here" + Mark attendance
 *   marked            ->  check-in time, worked time, live range meter
 */
const StatusCard = ({ vm }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  /* ---------- Marked ---------- */
  if (vm.active) {
    const { active } = vm;
    const used = vm.distance === null ? 0 : vm.distance / vm.radius; // 0.7 = 70 % of the allowed range
    const fill = Math.min(used, 1);
    const percent = Math.round(used * 100);
    const nearLimit = vm.inRange === true && used >= 0.8;
    const rangeColor =
      vm.inRange === null
        ? colors.textSecondary
        : !vm.inRange
        ? colors.error
        : nearLimit
        ? colors.warningText
        : colors.onlineDot;
    const rangeLabel =
      vm.inRange === null
        ? 'Checking range…'
        : !vm.inRange
        ? 'Outside work area'
        : nearLimit
        ? 'Near the limit'
        : 'Within work area';
    const meters = vm.distance === null ? '—' : formatDistance(vm.distance);

    return (
      <View style={styles.card}>
        <View style={styles.markedHead}>
          <View style={styles.checkBadge}>
            <CheckIcon color={colors.buttonText} size={22} strokeWidth={2.6} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.markedTitle}>Attendance marked</Text>
            <Text style={styles.muted} numberOfLines={1}>
              {placeTitle(active.place) ?? 'Saved location'}
              {placeSubtitle(active.place) ? ` · ${placeSubtitle(active.place)}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Checked in" value={formatTime(active.at)} styles={styles} />
          <Stat label="Working for" value={formatDuration(vm.workedMs)} styles={styles} divider />
          <Stat
            label="From work"
            value={vm.distance === null ? '—' : formatDistance(vm.distance)}
            styles={styles}
            divider
          />
        </View>

        {/* Range meter: your distance in meters, the allowed range, and how much of it is used */}
        <View style={styles.meter}>
          <View style={styles.meterTop}>
            <View style={styles.meterLabelRow}>
              <View style={[styles.dot, { backgroundColor: rangeColor }]} />
              <Text style={[styles.rangeLabel, { color: rangeColor }]} numberOfLines={1}>
                {rangeLabel}
              </Text>
            </View>
            <View style={[styles.meterPill, { borderColor: rangeColor }]}>
              <Text style={[styles.meterPillText, { color: rangeColor }]} numberOfLines={1}>
                {meters} / {vm.radius} m
              </Text>
            </View>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(fill * 100, 3)}%`, backgroundColor: rangeColor }]} />
          </View>
          <View style={styles.trackScale}>
            <Text style={styles.scaleText}>0 m</Text>
            <Text style={[styles.scaleText, { color: rangeColor, fontWeight: '700' }]}>
              {vm.distance === null ? '' : percent + '% of allowed range'}
            </Text>
            <Text style={styles.scaleText}>{vm.radius} m</Text>
          </View>
        </View>

        <Pressable
          onPress={vm.checkOut}
          disabled={vm.checkingOut}
          accessibilityRole="button"
          accessibilityLabel="Check out"
          style={({ pressed }) => [styles.button, styles.checkOutButton, pressed && styles.pressed]}
        >
          {vm.checkingOut ? (
            <ActivityIndicator color={colors.buttonText} />
          ) : (
            <Text style={styles.buttonText}>Check out</Text>
          )}
        </Pressable>

        <Text style={styles.note}>
          Stay within {vm.radius} m of this spot. If you move away, you get 2 minutes to come back before
          you’re logged out.
        </Text>
      </View>
    );
  }

  /* ---------- Location problem ---------- */
  if (vm.problem) {
    return (
      <View style={styles.card}>
        <View style={styles.center}>
          <View style={[styles.bigIcon, { backgroundColor: colors.warningBackground }]}>
            <WarningIcon color={colors.warningText} size={30} strokeWidth={2} />
          </View>
          <Text style={styles.title}>{vm.problem.title}</Text>
          <Text style={styles.message}>{vm.problem.message}</Text>
        </View>
        <Pressable
          onPress={vm.fixLocation}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <LocationIcon color={colors.buttonText} size={20} strokeWidth={2.2} />
          <Text style={styles.buttonText}>{vm.problem.action}</Text>
        </Pressable>
      </View>
    );
  }

  /* ---------- Fake GPS / VPN: no Mark button ---------- */
  if (vm.securityIssues.length > 0) {
    return (
      <View style={[styles.card, styles.blockedCard]}>
        <View style={styles.center}>
          <View style={[styles.bigIcon, { backgroundColor: colors.errorBackground }]}>
            <ShieldIcon color={colors.error} size={32} strokeWidth={2} />
          </View>
          <Text style={styles.title}>Turn off and try again</Text>
          <Text style={styles.message}>
            Attendance can only be marked with your phone’s real location.
          </Text>
        </View>

        <View style={styles.issues}>
          {vm.securityIssues.map(issue => (
            <View key={issue} style={styles.issue}>
              <View style={styles.issueIcon}>
                <WarningIcon color={colors.error} size={16} strokeWidth={2.2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.issueTitle}>{SECURITY_ISSUES[issue].title}</Text>
                <Text style={styles.issueFix}>{SECURITY_ISSUES[issue].fix}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={vm.recheckSecurity}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.retryButton, pressed && styles.pressed]}
        >
          <RefreshIcon color={colors.buttonText} size={20} strokeWidth={2.2} />
          <Text style={styles.buttonText}>I turned it off · Try again</Text>
        </Pressable>
      </View>
    );
  }

  /* ---------- Locating ---------- */
  if (!vm.currentCoords) {
    return (
      <View style={[styles.card, styles.center]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.title, styles.spaced]}>Finding your location…</Text>
        <Text style={styles.message}>Make sure location (GPS) is turned on.</Text>
      </View>
    );
  }

  /* ---------- Ready to mark ---------- */
  const coords = vm.currentCoords;
  const title = placeTitle(vm.place);
  const subtitle = placeSubtitle(vm.place);

  return (
    <View style={styles.card}>
      <View style={styles.center}>
        {/* Pin with soft rings */}
        <View style={styles.ringOuter}>
          <View style={styles.ringInner}>
            <View style={styles.pin}>
              <LocationIcon color={colors.buttonText} size={26} strokeWidth={2.2} />
            </View>
          </View>
        </View>

        <Text style={styles.eyebrow}>YOU’RE HERE</Text>
        <Text style={styles.title} numberOfLines={2}>
          {title ?? (vm.placeLoading ? 'Looking up address…' : 'Current location')}
        </Text>
        <Text style={styles.message} numberOfLines={1}>
          {subtitle ?? `${formatCoordinate(coords.latitude)}, ${formatCoordinate(coords.longitude)}`}
        </Text>

        <View style={styles.chips}>
          <View style={[styles.chip, vm.weakSignal && styles.chipWarn]}>
            <TargetIcon color={vm.weakSignal ? colors.warningText : colors.primarySoftText} size={14} />
            <Text style={[styles.chipText, vm.weakSignal && styles.chipTextWarn]}>
              ±{Math.round(coords.accuracy)} m {vm.weakSignal ? 'weak · need ≤' + vm.maxAccuracy + ' m' : 'accuracy'}
            </Text>
          </View>
          <View style={styles.chip}>
            <LocationIcon color={colors.primarySoftText} size={14} />
            <Text style={styles.chipText}>Range {vm.radius} m</Text>
          </View>
        </View>
      </View>

      {!vm.outsideArea && !vm.gpsReady && vm.gpsTimedOut ? (
        <>
          <Text style={styles.message}>
            GPS is still weak (±{Math.round(coords.accuracy)} m, need ≤{vm.maxAccuracy} m). Move near a window or outside,
            then retry.
          </Text>
          <Pressable
            onPress={vm.refresh}
            accessibilityRole="button"
            accessibilityLabel="Retry GPS"
            style={({ pressed }) => [styles.button, styles.retryButton, pressed && styles.pressed]}
          >
            <RefreshIcon color={colors.buttonText} size={20} strokeWidth={2.2} />
            <Text style={styles.buttonText}>Retry GPS</Text>
          </Pressable>
        </>
      ) : vm.outsideArea ? (
        <View style={styles.outsideBox} accessibilityRole="alert">
          <View style={styles.outsideIcon}>
            <WarningIcon color={colors.error} size={22} strokeWidth={2.2} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.outsideTitle}>You are outside the work area</Text>
            <Text style={styles.outsideText}>
              {vm.areaDistance !== null ? formatDistance(vm.areaDistance) + ' away' : 'Too far'} · allowed {vm.radius} m
            </Text>
            <Text style={styles.outsideHint}>Move closer to your work location to mark attendance.</Text>
          </View>
        </View>
      ) : vm.securityChecking ? (
        <View style={[styles.button, styles.checkingButton]}>
          <ActivityIndicator color={colors.textSecondary} />
          <Text style={styles.checkingText}>Checking device security…</Text>
        </View>
      ) : (
        <Pressable
          onPress={vm.markAttendance}
          disabled={vm.marking || !vm.gpsReady}
          accessibilityRole="button"
          accessibilityLabel="Mark attendance"
          style={({ pressed }) => [styles.button, styles.markButton, pressed && styles.pressed]}
        >
          {vm.marking ? (
            <ActivityIndicator color={colors.buttonText} />
          ) : !vm.gpsReady ? (
            <>
              <ActivityIndicator color={colors.buttonText} />
              <Text style={styles.buttonText}>Getting accurate GPS…</Text>
            </>
          ) : (
            <>
              <AttendanceIcon color={colors.buttonText} size={22} strokeWidth={2.2} />
              <Text style={styles.buttonText}>Mark attendance</Text>
            </>
          )}
        </Pressable>
      )}
      <View style={styles.secureRow}>
        <ShieldIcon color={colors.successText} size={14} strokeWidth={2.2} />
        <Text style={styles.secureText}>Selfie required · Real GPS only · Fake GPS & VPN blocked</Text>
      </View>
    </View>
  );
};

/* Small stat column */
const Stat = ({
  label,
  value,
  divider,
  styles,
}: {
  label: string;
  value: string;
  divider?: boolean;
  styles: ReturnType<typeof makeStyles>;
}) => (
  <View style={[styles.stat, divider && styles.statDivider]}>
    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: {
      backgroundColor: c.card,
      borderRadius: 24,
      padding: 18,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      ...cardShadow(c, isDark, true),
    },
    center: { alignItems: 'center' },
    spaced: { marginTop: 14 },

    /* Ready */
    ringOuter: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: c.brandGreenSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    ringInner: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pin: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
      color: c.brandGreenText,
      marginBottom: 4,
    },
    title: { fontSize: 18, fontWeight: '800', color: c.text, textAlign: 'center' },
    message: {
      fontSize: 13.5,
      lineHeight: 19,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: 4,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    chipWarn: { backgroundColor: c.warningBackground },
    chipText: { fontSize: 12, fontWeight: '600', color: c.primarySoftText },
    chipTextWarn: { color: c.warningText },

    /* Buttons */
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      minHeight: 54,
      borderRadius: 16,
      marginTop: 18,
      backgroundColor: c.buttonBackground,
    },
    markButton: { backgroundColor: c.brandGreen },
    checkOutButton: { backgroundColor: c.error, marginTop: 14 },
    retryButton: { backgroundColor: c.buttonBackground },
    checkingButton: { backgroundColor: c.subtleBackground },
    checkingText: { color: c.textSecondary, fontSize: 15, fontWeight: '700' },
    outsideBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      marginTop: 4,
      borderRadius: 16,
      backgroundColor: c.errorBackground,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.error,
    },
    outsideIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    outsideTitle: { fontSize: 15, fontWeight: '800', color: c.error },
    outsideText: { fontSize: 13, fontWeight: '700', color: c.text, marginTop: 2 },
    outsideHint: { fontSize: 12, color: c.textSecondary, marginTop: 3 },
    secureRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: 12,
    },
    secureText: { fontSize: 12, fontWeight: '600', color: c.successText },

    /* Blocked (fake GPS / VPN) */
    blockedCard: { borderWidth: 1, borderColor: c.errorBackground },
    issues: { marginTop: 16, gap: 10 },
    issue: {
      flexDirection: 'row',
      gap: 10,
      padding: 12,
      borderRadius: 14,
      backgroundColor: c.errorBackground,
    },
    issueIcon: {
      width: 28,
      height: 28,
      borderRadius: 9,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    issueTitle: { fontSize: 14, fontWeight: '800', color: c.error },
    issueFix: { fontSize: 12.5, lineHeight: 17, color: c.text, marginTop: 2 },
    buttonText: { color: c.buttonText, fontSize: 16, fontWeight: '800' },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    note: { fontSize: 12, lineHeight: 17, color: c.textSecondary, textAlign: 'center', marginTop: 12 },

    /* Problem */
    bigIcon: {
      width: 68,
      height: 68,
      borderRadius: 34,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },

    /* Marked */
    markedHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    checkBadge: {
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: c.brandGreen,
      alignItems: 'center',
      justifyContent: 'center',
    },
    markedTitle: { fontSize: 18, fontWeight: '800', color: c.text },
    muted: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    stats: {
      flexDirection: 'row',
      marginTop: 16,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: c.subtleBackground,
    },
    stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
    statDivider: { borderLeftWidth: 1, borderLeftColor: c.border },
    statValue: { fontSize: 16, fontWeight: '800', color: c.text },
    statLabel: { fontSize: 11, color: c.textSecondary, marginTop: 2 },
    rangeHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    rangeLabel: { flexShrink: 1, fontSize: 13, fontWeight: '700' },
    meter: { alignSelf: 'stretch', marginTop: 16 },
    meterTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    meterLabelRow: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
    meterPill: {
      flexShrink: 0,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 12,
      borderWidth: 1,
      backgroundColor: c.surface,
    },
    meterPillText: { fontSize: 12, fontWeight: '800' },
    rangeLimit: { fontSize: 12, color: c.textSecondary },
    track: {
      height: 10,
      borderRadius: 5,
      backgroundColor: c.subtleBackground,
      marginTop: 10,
      overflow: 'hidden',
    },
    fill: { height: 10, borderRadius: 5 },
    trackScale: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 5 },
    scaleText: { fontSize: 10.5, color: c.textSecondary },
  });

export default memo(StatusCard);
