import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import useAppTheme from '../../core/theme/useAppTheme';
import { ThemeColors } from '../../core/theme/colors';
import { getDashboardQuickActions } from '../../features/dashboard/registry/dashboardRegistry';
import { useAccess } from '../../core/access/accessStore';
import { useRoleGroup } from '../../features/dashboard/model/roles';
import { QuickAction } from '../../features/dashboard/types/DashboardTypes';
import { runQuickAction } from '../../features/dashboard/utils/runQuickAction';
import { serverModules } from '../../features/modules/model/modules';
import { BoltIcon } from '../../shared/icons/Icons';
import QrIcon from '../../shared/icons/QrIcon';
import { Routes } from '../routes';
import { NavigationService } from '../navigationRef';
import { useNavConfig } from '../dynamic/navConfigStore';
import QuickActionFan, { FanAnchor } from './QuickActionFan';
import { QUICK_SLOT } from './quickFanLayout';

const ICON_SIZE = 19;
const BAR_HEIGHT = 60; // icon row (without the bottom safe area)
const PAD_X = 8;
const CIRCLE = 52;
const NOTCH_HALF = 48; // half width of the curve
const NOTCH_DEPTH = 32; // how deep the curve cuts into the bar
const CIRCLE_TOP = -26; // circle top relative to the bar's top edge
const CORNER = 26;

/** Flat bar outline with a smooth curved notch in the middle of a 2W-wide canvas */
const buildPaths = (w: number, h: number) => {
  const c = w; // notch center
  const top =
    `M0 0 H${c - NOTCH_HALF} ` +
    `C${c - NOTCH_HALF + 22} 0 ${c - 30} ${NOTCH_DEPTH} ${c} ${NOTCH_DEPTH} ` +
    `C${c + 30} ${NOTCH_DEPTH} ${c + NOTCH_HALF - 22} 0 ${c + NOTCH_HALF} 0 H${2 * w}`;
  const notch =
    `M${c - NOTCH_HALF} 0 ` +
    `C${c - NOTCH_HALF + 22} 0 ${c - 30} ${NOTCH_DEPTH} ${c} ${NOTCH_DEPTH} ` +
    `C${c + 30} ${NOTCH_DEPTH} ${c + NOTCH_HALF - 22} 0 ${c + NOTCH_HALF} 0`;
  return { line: top, notch, fill: `${top} V${h} H0 Z` };
};

/* ------------------------------------------------------------------
 * One tab (the active tab's icon is drawn inside the floating circle)
 * ------------------------------------------------------------------ */
interface TabItemProps {
  routeKey: string;
  routeName: string;
  label: string;
  renderIcon?: BottomTabNavigationOptions['tabBarIcon'];
  focused: boolean;
  badge?: number | string;
  colors: ThemeColors;
  navigation: BottomTabBarProps['navigation'];
}

const TabItem = memo(
  ({ routeKey, routeName, label, renderIcon, focused, badge, colors, navigation }: TabItemProps) => {
    const onPress = useCallback(() => {
      const event = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) {
        navigation.navigate(routeName);
      }
    }, [navigation, routeKey, routeName, focused]);

    const onLongPress = useCallback(() => {
      navigation.emit({ type: 'tabLongPress', target: routeKey });
    }, [navigation, routeKey]);

    const showBadge = badge !== undefined && badge !== null && badge !== '';

    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={showBadge ? `${label}, ${badge} new` : label}
      >
        <View style={[styles.iconWrap, focused && styles.hidden]}>
          {renderIcon?.({ focused, color: colors.textSecondary, size: ICON_SIZE })}
          {showBadge && (
            <View style={[styles.badge, { borderColor: colors.surface }]}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {typeof badge === 'number' && badge > 99 ? '99+' : badge}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  },
);

/* ------------------------------------------------------------------
 * The "Quick" button: not a screen, it opens the curved quick action menu
 * ------------------------------------------------------------------ */
const QuickButton = memo(({ onPress, color }: { onPress: () => void; color: string }) => (
  <Pressable
    onPress={onPress}
    style={styles.item}
    accessibilityRole="button"
    accessibilityLabel="Quick actions"
    accessibilityHint="Opens a menu of shortcuts"
  >
    <View style={styles.iconWrap}>
      <BoltIcon color={color} size={ICON_SIZE} strokeWidth={1.9} />
    </View>
  </Pressable>
));

/* The scanner button: opens the barcode / QR scanner. Only shown when the menu has Inventory. */
const ScanButton = memo(({ onPress, color }: { onPress: () => void; color: string }) => (
  <Pressable onPress={onPress} style={styles.item} accessibilityRole="button" accessibilityLabel="Scan barcode or QR code">
    <View style={styles.iconWrap}>
      <QrIcon color={color} size={ICON_SIZE} strokeWidth={1.9} />
    </View>
  </Pressable>
));

/* ------------------------------------------------------------------
 * Whole bar: icon / label / badge come from each tab's options
 * ------------------------------------------------------------------ */
const AppTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const colors = useAppTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);

  const count = state.routes.length;
  const slide = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const barRef = useRef<React.ComponentRef<typeof View>>(null);

  // Quick button: loads the quick actions of the dashboard, as many as the curve holds.
  // No actions (or only one tab = no bar) -> no Quick button.
  const { dashboard } = useNavConfig();
  const role = useRoleGroup();
  const access = useAccess();
  const quickActions = useMemo(
    () => getDashboardQuickActions(dashboard, Number.MAX_SAFE_INTEGER, role, access),
    [dashboard, role, access],
  );
  const hasQuick = count > 1 && quickActions.length > 0;
  // Bottom bar order: Home, Quick, then the other tabs (Attendance, Profile)
  // Scanner button at the end of the bar, only when the server menu has Inventory
  const hasScan = count > 1 && !!serverModules(access)?.some(m => m.route === 'Inventory');
  // Bar order: the tabs, Quick after the first one, and the Scan button in the exact middle
  const order: (number | 'quick' | 'scan')[] = state.routes.map((_, i) => i);
  if (hasQuick) {
    order.splice(QUICK_SLOT, 0, 'quick');
  }
  if (hasScan) {
    order.splice(Math.floor(order.length / 2), 0, 'scan');
  }
  const slotCount = order.length;
  const quickSlot = order.indexOf('quick');
  // Where the active tab sits once the Quick slot is counted
  const activeSlot = order.indexOf(state.index);

  const [fanOpen, setFanOpen] = useState(false);
  const [anchor, setAnchor] = useState<FanAnchor | null>(null);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(Math.round(e.nativeEvent.layout.width));
  }, []);

  // Slide the curve + circle to the active tab (first time: jump, no animation)
  useEffect(() => {
    if (!width || slotCount === 0) {
      return;
    }
    const centerX = PAD_X + ((width - PAD_X * 2) / slotCount) * (activeSlot + 0.5);
    if (!placed.current) {
      placed.current = true;
      slide.setValue(centerX);
      return;
    }
    Animated.spring(slide, {
      toValue: centerX,
      friction: 9,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [activeSlot, width, slotCount, slide]);

  // Changing tab (or losing the Quick button) closes the menu
  useEffect(() => {
    setFanOpen(false);
  }, [state.index, hasQuick]);

  const openFan = useCallback(() => {
    // Where the bar and the Quick button are on screen (the menu draws in its own layer)
    barRef.current?.measureInWindow((x, y, w) => {
      const slotWidth = (w - PAD_X * 2) / slotCount;
      setAnchor({
        barTop: y,
        buttonX: x + PAD_X + slotWidth * (quickSlot + 0.5),
        rowHeight: BAR_HEIGHT,
      });
      setFanOpen(true);
    });
  }, [slotCount, quickSlot]);

  const openScanner = useCallback(() => NavigationService.navigate(Routes.QrScanner), []);
  const closeFan = useCallback(() => setFanOpen(false), []);

  const selectAction = useCallback(
    (action: QuickAction) => {
      setFanOpen(false);
      runQuickAction(action, tab => navigation.navigate(tab));
    },
    [navigation],
  );

  // Only one tab (e.g. just Home) -> no bottom bar
  if (count <= 1) {
    return null;
  }

  const bottomInset = Math.max(insets.bottom, 10);
  const totalHeight = BAR_HEIGHT + bottomInset;
  const paths = width ? buildPaths(width, totalHeight) : null;

  const activeRoute = state.routes[state.index];
  const activeOptions = descriptors[activeRoute.key].options;

  const renderRoute = (index: number) => {
    const route = state.routes[index];
    const { options } = descriptors[route.key];
    const label =
      typeof options.tabBarLabel === 'string' ? options.tabBarLabel : options.title ?? route.name;

    return (
      <TabItem
        key={route.key}
        routeKey={route.key}
        routeName={route.name}
        label={label}
        renderIcon={options.tabBarIcon}
        focused={state.index === index}
        badge={options.tabBarBadge}
        colors={colors}
        navigation={navigation}
      />
    );
  };

  return (
    <View
      ref={barRef}
      collapsable={false}
      accessibilityRole="tablist"
      onLayout={onLayout}
      style={[styles.bar, { height: totalHeight, paddingBottom: bottomInset }]}
    >
      {/* Bar shape: clipped to rounded top corners, notch follows the active tab */}
      {paths && (
        <View style={styles.clip} pointerEvents="none">
          <Animated.View
            style={{
              width: width * 2,
              height: totalHeight,
              transform: [{ translateX: Animated.subtract(slide, width) }],
            }}
          >
            <Svg width={width * 2} height={totalHeight}>
              <Path d={paths.fill} fill={colors.surface} />
              <Path d={paths.line} fill="none" stroke={colors.border} strokeWidth={StyleSheet.hairlineWidth} />
              {/* Soft light-blue curve */}
              <Path
                d={paths.notch}
                fill="none"
                stroke={colors.primarySoft}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        </View>
      )}

      {/* Floating circle holding the active icon */}
      {paths && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.circle,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primarySoft,
              shadowColor: colors.shadow,
            },
            { transform: [{ translateX: Animated.subtract(slide, CIRCLE / 2) }] },
          ]}
        >
          {activeOptions.tabBarIcon?.({ focused: true, color: colors.primary, size: ICON_SIZE + 3 })}
        </Animated.View>
      )}

      {/* Tabs, with the Quick button in the middle */}
      {order.map(slot =>
        slot === 'quick' ? (
          <QuickButton key="quick" onPress={openFan} color={colors.textSecondary} />
        ) : slot === 'scan' ? (
          <ScanButton key="scan" onPress={openScanner} color={colors.textSecondary} />
        ) : (
          renderRoute(slot)
        ),
      )}

      {hasQuick && (
        <QuickActionFan
          visible={fanOpen}
          anchor={anchor}
          actions={quickActions}
          onClose={closeFan}
          onSelect={selectAction}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingHorizontal: PAD_X,
    // Transparent: the SVG draws the bar, so the notch shows the screen behind it
    backgroundColor: 'transparent',
  },
  clip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    borderTopLeftRadius: CORNER,
    borderTopRightRadius: CORNER,
  },
  circle: {
    position: 'absolute',
    top: CIRCLE_TOP,
    left: 0,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8 },
      android: { elevation: 8 },
    }),
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 56,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { opacity: 0 },
  badge: {
    position: 'absolute',
    top: 2,
    left: 30,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    backgroundColor: '#D32F2F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', lineHeight: 12 },
});

export default memo(AppTabBar);
