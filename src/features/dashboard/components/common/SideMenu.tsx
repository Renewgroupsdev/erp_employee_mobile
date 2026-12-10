import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { HOME_KEY, ModuleConfig } from '../../../modules/model/modules';
import { ChevronRightIcon, GridIcon, LogoutIcon } from '../../../../shared/icons/Icons';
import { EmployeeProfile } from '../../model/dashboard.types';
import { useMenuModules } from '../../../modules/model/useMenuModules';

interface Props {
  visible: boolean;
  /** Only what the drawer header shows */
  manager: Pick<EmployeeProfile, 'fullName' | 'role' | 'clinicName'>;
  initials: string;
  activeTab?: string;
  onClose: () => void;
  /** HOME_KEY or a module key */
  onNavigate: (menuKey: string) => void;
  /** Called once the drawer has fully closed and left the screen */
  onClosed?: () => void;
  onLogout: () => void;
}

/** Sub menu geometry: the dotted line runs under the centre of the parent's icon tile */
const KID_H = 44;
const KID_X = 28;
const KID_LINE_W = 56;

const DRAWER_WIDTH = Math.min(320, Dimensions.get('window').width * 0.8);

/**
 * Left drawer opened by the ☰ button.
 * Menu items = the tabs in your nav config, so it always matches the bottom bar.
 */
const SideMenu = ({ visible, manager, initials, activeTab, onClose, onNavigate, onClosed, onLogout }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const modules = useMenuModules();
  // Home + the menu the server sent for this user (built-in list only when none was sent)
  const items: readonly Pick<ModuleConfig, 'key' | 'label' | 'icon' | 'children' | 'route'>[] = [
    { key: HOME_KEY, label: 'Home', icon: 'home' },
    ...modules,
  ];
  // Menu items with a sub menu that are open right now
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpen(prev => {
      const next = new Set(prev);
      if (!next.delete(key)) {
        next.add(key);
      }
      return next;
    });

  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) {
            setMounted(false);
            // After the Modal is gone (next frame), so nothing animates on top of it
            requestAnimationFrame(() => onClosed?.());
          }
        },
      );
    }
  }, [visible, progress]); // eslint-disable-line react-hooks/exhaustive-deps

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-DRAWER_WIDTH, 0],
  });

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      </Animated.View>

      <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
        <SafeAreaView edges={['bottom']} style={styles.flex}>
          {/* Header: brand blue block, avatar, name, role pill */}
          <View style={styles.head}>
            <View style={styles.headCircle} />
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {manager.fullName}
            </Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText} numberOfLines={1}>
                {manager.role}
              </Text>
            </View>
          </View>

          {/* Menu: Home + every module (features/modules/model/modules.ts) */}
          <ScrollView style={styles.flex} contentContainerStyle={styles.list}>
            <Text style={styles.section}>MENU</Text>
            {items.map(tab => {
              const Icon = ICON_REGISTRY[tab.icon] ?? GridIcon;
              const active = tab.key === activeTab;
              const kids = tab.children ?? [];
              const expanded = kids.length > 0 && open.has(tab.key);
              return (
                <View key={tab.key}>
                  <Pressable
                    // Row opens its screen when it has one; the arrow (below) opens the sub menu
                    onPress={() => (kids.length > 0 && !tab.route ? toggle(tab.key) : onNavigate(tab.key))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, expanded: kids.length ? expanded : undefined }}
                    style={({ pressed }) => [styles.item, (active || pressed) && styles.itemActive]}
                  >
                    <View style={[styles.iconTile, expanded && styles.iconTileOn]}>
                      <Icon color={expanded ? colors.onPrimary : colors.primary} size={20} strokeWidth={1.8} />
                    </View>
                    <Text
                      style={[styles.itemLabel, styles.flex, expanded && styles.itemLabelOn]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                    <Pressable
                      disabled={kids.length === 0}
                      onPress={() => toggle(tab.key)}
                      hitSlop={12}
                      accessibilityLabel={expanded ? 'Collapse sub menu' : 'Expand sub menu'}
                      style={{ transform: [{ rotate: kids.length ? (expanded ? '-90deg' : '90deg') : '0deg' }] }}
                    >
                      <ChevronRightIcon color={colors.textSecondary} size={18} />
                    </Pressable>
                  </Pressable>

                  {/* Sub menu: dotted connector + small icon + label */}
                  {expanded
                    ? kids.map((kid, i) => {
                        const KidIcon = ICON_REGISTRY[kid.icon] ?? GridIcon;
                        const last = i === kids.length - 1;
                        return (
                          <Pressable
                            key={kid.key}
                            onPress={() => onNavigate(kid.key)}
                            accessibilityRole="button"
                            style={({ pressed }) => [styles.kid, pressed && styles.itemActive]}
                          >
                            <Svg width={KID_LINE_W} height={KID_H} style={styles.kidLine}>
                              <Line
                                x1={KID_X}
                                y1={0}
                                x2={KID_X}
                                y2={last ? KID_H / 2 : KID_H}
                                stroke={colors.primary}
                                strokeWidth={1.2}
                                strokeDasharray="2,3"
                              />
                              <Line
                                x1={KID_X}
                                y1={KID_H / 2}
                                x2={KID_LINE_W - 4}
                                y2={KID_H / 2}
                                stroke={colors.primary}
                                strokeWidth={1.2}
                                strokeDasharray="2,3"
                              />
                            </Svg>
                            <KidIcon color={colors.textSecondary} size={18} strokeWidth={1.8} />
                            <Text style={styles.kidLabel} numberOfLines={1}>
                              {kid.label}
                            </Text>
                          </Pressable>
                        );
                      })
                    : null}
                </View>
              );
            })}
          </ScrollView>

          {/* Logout */}
          <View style={styles.footer}>
            <Pressable onPress={onLogout} accessibilityRole="button" style={styles.logoutRow}>
              <LogoutIcon color={colors.primary} size={20} />
              <Text style={styles.logoutText}>Log out</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    // Full-screen backdrop: tapping anywhere outside the drawer closes it.
    // (absoluteFillObject was removed in newer RN, which left this with no size.)
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: c.overlay,
    },
    drawer: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: DRAWER_WIDTH,
      backgroundColor: c.surface,
      overflow: 'hidden',
    },
    head: {
      backgroundColor: c.primary,
      paddingTop: (StatusBar.currentHeight ?? 44) + 20,
      paddingHorizontal: 20,
      paddingBottom: 20,
      overflow: 'hidden',
    },
    headCircle: {
      position: 'absolute',
      top: -60,
      right: -60,
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: 'rgba(255,255,255,0.10)',
    },
    avatar: {
      width: 60,
      height: 60,
      borderRadius: 18,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: c.primary, fontSize: 20, fontWeight: '800' },
    name: { marginTop: 14, fontSize: 17, fontWeight: '700', color: c.onPrimary },
    rolePill: {
      alignSelf: 'flex-start',
      marginTop: 8,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.22)',
    },
    rolePillText: { fontSize: 11, fontWeight: '700', color: c.onPrimary },
    list: { paddingHorizontal: 12, paddingBottom: 8 },
    section: {
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 1,
      color: c.textSecondary,
      paddingHorizontal: 8,
      paddingTop: 18,
      paddingBottom: 8,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 52,
      paddingHorizontal: 8,
      borderRadius: 14,
    },
    itemActive: { backgroundColor: c.primarySoft },
    iconTile: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconTileOn: { backgroundColor: c.primary },
    itemLabel: { fontSize: 15, fontWeight: '600', color: c.text },
    itemLabelOn: { color: c.primary, fontWeight: '700' },
    kid: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: KID_H,
      borderRadius: 12,
    },
    kidLine: { marginRight: -2 },
    kidLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: c.text },
    footer: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      paddingHorizontal: 20,
    },
    logoutRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 56,
    },
    logoutText: { fontSize: 15, fontWeight: '600', color: c.primary },
  });

export default memo(SideMenu);
