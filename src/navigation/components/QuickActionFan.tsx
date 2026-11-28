import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { QuickAction } from '../../features/dashboard/types/DashboardTypes';
import { CloseIcon, GridIcon } from '../../shared/icons/Icons';
import { getTint } from '../../shared/ui/tint';
import { ICON_REGISTRY } from '../dynamic/iconRegistry';
import { arcPoint, computeFanArc, computeSweepOffsets, MAX_FAN_ITEMS } from './quickFanLayout';

const ITEM_SIZE = 54;
const LABEL_WIDTH = 84;
const CLOSE_SIZE = 46;
const HINT_ARC_HEIGHT = 56;
/** Share of the animation between one item starting and the next (clockwise order) */
const STAGGER = 0.1;
/** Points along each icon's path (more = a smoother curve) */
const SWEEP_STEPS = 14;

export interface FanAnchor {
  /** Top of the tab bar, in window coordinates */
  barTop: number;
  /** Center of the Quick button, in window coordinates */
  buttonX: number;
  /** Height of the bar's icon row (the button is centered in it) */
  rowHeight: number;
}

interface Props {
  visible: boolean;
  anchor: FanAnchor | null;
  actions: readonly QuickAction[];
  onClose: () => void;
  onSelect: (action: QuickAction) => void;
}

/**
 * The curved quick action menu: icons appear one after another and sweep clockwise along a
 * curve to their places, a dimmed backdrop sits behind, the button turns into an X. Tap an icon to run it, tap the X or
 * anywhere else (or Android back) to close.
 * It is a transparent Modal so it draws above the whole screen and every touch works on
 * Android and iOS (a view that sticks out of the tab bar would not receive touches).
 */
const QuickActionFan = ({ visible, anchor, actions: allActions, onClose, onSelect }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();

  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  // The curve holds MAX_FAN_ITEMS at a time. With more actions, swipe along the curve to
  // rotate through the FULL list (swipe left = next ones, swipe right = previous ones).
  const [start, setStart] = useState(0);
  const maxStart = Math.max(0, allActions.length - MAX_FAN_ITEMS);
  const startRef = useRef(0);
  startRef.current = start;
  const maxStartRef = useRef(0);
  maxStartRef.current = maxStart;

  const actions = useMemo(
    () => allActions.slice(start, start + MAX_FAN_ITEMS),
    [allActions, start],
  );

  useEffect(() => {
    if (visible) {
      setStart(0); // always open on the first actions
    }
  }, [visible]);

  const panResponder = useMemo(() => {
    const STEP = 48; // pixels of horizontal drag per action
    let lastStep = 0;
    return PanResponder.create({
      // Capture phase: the swipe wins over the icons / backdrop under the finger, so it works
      // on the WHOLE screen, not only where nothing else is touchable
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        lastStep = 0;
      },
      onPanResponderMove: (_, g) => {
        const step = Math.trunc(-g.dx / STEP);
        if (step !== lastStep) {
          const next = Math.min(
            maxStartRef.current,
            Math.max(0, startRef.current + (step - lastStep)),
          );
          lastStep = step;
          if (next !== startRef.current) {
            setStart(next);
          }
        }
      },
    });
  }, []);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      // Closing plays the same sweep backwards (counter-clockwise), a bit faster
      Animated.timing(progress, {
        toValue: 0,
        duration: 320,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible, progress]);

  // The curve, the resting spot of each icon, and the clockwise path each one travels
  const arc = useMemo(
    () => computeFanArc({ count: actions.length, width, itemSize: ITEM_SIZE }),
    [actions.length, width],
  );
  const points = useMemo(() => arc.angles.map(angle => arcPoint(arc, angle)), [arc]);
  const sweeps = useMemo(
    () => arc.angles.map(angle => computeSweepOffsets(arc, angle, SWEEP_STEPS)),
    [arc],
  );

  if (!mounted || !anchor) {
    return null;
  }

  const buttonCenterY = anchor.barTop + anchor.rowHeight / 2;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      {/* Root: catches a horizontal swipe anywhere to rotate through the full list */}
      <View style={styles.fill} {...panResponder.panHandlers}>
      {/* Dimmed backdrop: tap anywhere to close */}
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          style={styles.fill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close quick actions"
        />
      </Animated.View>

      {/* The icons on the curve */}
      {actions.map((action, i) => {
        const point = points[i];
        if (!point) {
          return null;
        }
        const Icon = ICON_REGISTRY[action.icon] ?? GridIcon;
        const tint = getTint(colors, action.tint ?? 'primary');

        // Each item appears at the left end of the curve and sweeps CLOCKWISE along it to its
        // spot, one after another (an item further right starts later and travels further).
        const window = 1 - STAGGER * (actions.length - 1);
        const p = progress.interpolate({
          inputRange: [STAGGER * i, STAGGER * i + window],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        });
        const sweep = sweeps[i];
        const along = sweep.map((_, k) => k / SWEEP_STEPS);

        return (
          <Animated.View
            key={i}
            pointerEvents="box-none"
            style={[
              styles.slot,
              {
                left: point.x - LABEL_WIDTH / 2,
                top: anchor.barTop + point.y - ITEM_SIZE / 2,
                opacity: p.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }),
                transform: [
                  { translateX: p.interpolate({ inputRange: along, outputRange: sweep.map(s => s.dx) }) },
                  { translateY: p.interpolate({ inputRange: along, outputRange: sweep.map(s => s.dy) }) },
                  { scale: p.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 1, 1] }) },
                ],
              },
            ]}
          >
            <Pressable
              onPress={() => onSelect(action)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                styles.circle,
                { backgroundColor: tint.tile, borderColor: tint.bg },
                pressed && styles.pressed,
              ]}
            >
              <Icon color={tint.fg} size={22} strokeWidth={2.1} />
            </Pressable>
            <View style={styles.labelChip}>
              <Text style={styles.label} numberOfLines={1}>
                {action.label}
              </Text>
            </View>
          </Animated.View>
        );
      })}

      {/* Scroll hint: one faint double-headed arch inside the curve, above the Quick button.
          Left head = swipe one way, right head = the other. Not touchable. */}
      {maxStart > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.hintArc,
            {
              left: width * 0.28,
              top: anchor.barTop - 106,
              width: width * 0.44,
              opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }),
            },
          ]}
        >
          <Svg width="100%" height={HINT_ARC_HEIGHT} viewBox="0 0 160 60" preserveAspectRatio="none" fill="none">
            <Path
              d="M10 50 A70 42 0 0 1 150 50"
              stroke={colors.primarySoftText}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <Path
              d="M2 40 L10 50 L19 42"
              stroke={colors.primarySoftText}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M141 42 L150 50 L158 40"
              stroke={colors.primarySoftText}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      )}

      {/* Stand-in for the Quick button, now an X (the real one is under the backdrop) */}
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close quick actions"
        style={[
          styles.closeButton,
          {
            left: anchor.buttonX - CLOSE_SIZE / 2,
            top: buttonCenterY - CLOSE_SIZE / 2,
          },
        ]}
      >
        <CloseIcon color={colors.primarySoftText} size={20} strokeWidth={2.4} />
      </Pressable>
      </View>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1 },
    backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.28)' },
    slot: { position: 'absolute', width: LABEL_WIDTH, alignItems: 'center' },
    circle: {
      width: ITEM_SIZE,
      height: ITEM_SIZE,
      borderRadius: ITEM_SIZE / 2,
      borderWidth: 3,
      alignItems: 'center',
      justifyContent: 'center',
      ...Platform.select({
        ios: {
          shadowColor: c.shadow,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.22,
          shadowRadius: 8,
        },
        android: { elevation: 6 },
      }),
    },
    pressed: { opacity: 0.85, transform: [{ scale: 0.94 }] },
    // Label on a small solid chip so it reads on the dimmed backdrop in light and dark mode
    labelChip: {
      marginTop: 6,
      maxWidth: LABEL_WIDTH,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: c.surface,
    },
    label: { fontSize: 11, fontWeight: '700', color: c.text },
    hintArc: { position: 'absolute', height: HINT_ARC_HEIGHT },
    closeButton: {
      position: 'absolute',
      width: CLOSE_SIZE,
      height: CLOSE_SIZE,
      borderRadius: CLOSE_SIZE / 2,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default memo(QuickActionFan);
