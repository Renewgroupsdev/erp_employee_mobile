import React, { memo, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ATTENDANCE_CONFIG } from '../../../../core/constants/appConstants';
import { getAllowedRadius } from '../../service/attendanceStore';
import { formatDistance } from '../../../../core/location';
import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { LocationIcon, LogoutIcon, RefreshIcon } from '../../../../shared/icons/Icons';
import { formatCountdown } from '../../model/attendance.utils';

interface Props {
  visible: boolean;
  deadline: number | null;
  distance: number | null;
  /** Fake GPS turned on after marking */
  mockDetected: boolean;
  rechecking: boolean;
  onRecheck: () => void;
  onLogout: () => void;
}

const RING_SIZE = 132;
const RING_STROKE = 10;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * "You left your work area" alert with a 2 minute countdown ring.
 * Closes by itself when the user is back in range.
 */
const OutOfRangeAlert = ({
  visible,
  deadline,
  distance,
  mockDetected,
  rechecking,
  onRecheck,
  onLogout,
}: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [now, setNow] = useState(Date.now());
  const scale = useRef(new Animated.Value(0.9)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  // Tick every second while shown
  useEffect(() => {
    if (!visible) {
      return;
    }
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [visible]);

  // Pop-in + pulsing icon
  useEffect(() => {
    if (!visible) {
      return;
    }
    scale.setValue(0.9);
    Animated.spring(scale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, scale, pulse]);

  const remaining = deadline ? Math.max(0, deadline - now) : 0;
  const fraction = remaining / ATTENDANCE_CONFIG.OUT_OF_RANGE_GRACE_MS;
  const urgent = remaining < 30 * 1000;
  const ringColor = urgent ? colors.error : colors.badge;

  const pulseStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { transform: [{ scale }] }]} accessibilityViewIsModal>
          {/* Icon with pulse */}
          <View style={styles.iconWrap}>
            <Animated.View style={[styles.pulse, pulseStyle]} />
            <View style={styles.iconCircle}>
              <LocationIcon color={colors.error} size={28} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={styles.title} accessibilityRole="header">
            {mockDetected ? 'Fake GPS detected' : 'You’re outside your work area'}
          </Text>
          <Text style={styles.message}>
            {mockDetected ? (
              <>
                A fake GPS / mock location app is active. Turn it off within the time below, or you’ll be
                logged out automatically.
              </>
            ) : (
              <>
                {distance !== null ? (
                  <>
                    You are <Text style={styles.strong}>{formatDistance(distance)}</Text> away from where
                    you marked attendance.{' '}
                  </>
                ) : null}
                Please return within{' '}
                <Text style={styles.strong}>{getAllowedRadius()} m</Text>, or you’ll be
                logged out automatically.
              </>
            )}
          </Text>

          {/* Countdown ring */}
          <View style={styles.ring} accessibilityLabel={`${formatCountdown(remaining)} remaining`}>
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                stroke={colors.subtleBackground}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                stroke={ringColor}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.countdown, urgent && { color: colors.error }]}>
                {formatCountdown(remaining)}
              </Text>
              <Text style={styles.countdownLabel}>remaining</Text>
            </View>
          </View>

          {/* Actions */}
          <Pressable
            onPress={onRecheck}
            disabled={rechecking}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            {rechecking ? (
              <ActivityIndicator color={colors.buttonText} />
            ) : (
              <>
                <RefreshIcon color={colors.buttonText} size={18} strokeWidth={2.2} />
                <Text style={styles.primaryText}>
                  {mockDetected ? 'I turned it off · Recheck' : 'I’m back · Recheck location'}
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={onLogout}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          >
            <LogoutIcon color={colors.error} size={18} strokeWidth={2.2} />
            <Text style={styles.secondaryText}>Log out now</Text>
          </Pressable>

          <Text style={styles.hint}>
            {mockDetected
              ? 'This alert closes by itself once real GPS is back.'
              : 'This alert closes by itself when you’re back in range.'}
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: c.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    card: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: c.surface,
      borderRadius: 28,
      paddingHorizontal: 22,
      paddingTop: 26,
      paddingBottom: 18,
      alignItems: 'center',
    },
    iconWrap: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    pulse: {
      position: 'absolute',
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: c.error,
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: c.errorBackground,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { fontSize: 19, fontWeight: '800', color: c.text, textAlign: 'center' },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: 8,
    },
    strong: { fontWeight: '700', color: c.text },
    ring: {
      width: RING_SIZE,
      height: RING_SIZE,
      marginVertical: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ringCenter: { position: 'absolute', alignItems: 'center' },
    countdown: { fontSize: 30, fontWeight: '800', color: c.text, fontVariant: ['tabular-nums'] },
    countdownLabel: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    primaryBtn: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 50,
      borderRadius: 14,
      backgroundColor: c.buttonBackground,
    },
    primaryText: { color: c.buttonText, fontSize: 15, fontWeight: '700' },
    secondaryBtn: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 48,
      borderRadius: 14,
      marginTop: 10,
      backgroundColor: c.errorBackground,
    },
    secondaryText: { color: c.error, fontSize: 15, fontWeight: '700' },
    pressed: { opacity: 0.8 },
    hint: { fontSize: 12, color: c.textSecondary, marginTop: 12, textAlign: 'center' },
  });

export default memo(OutOfRangeAlert);
