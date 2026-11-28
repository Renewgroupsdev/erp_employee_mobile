import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { useNavConfig } from '../../../../navigation/dynamic/navConfigStore';
import { GridIcon, LogoutIcon, MoonIcon } from '../../../../shared/icons/Icons';
import { BranchManagerProfile } from '../../model/branchManager.types';

interface Props {
  visible: boolean;
  /** Only what the drawer header shows */
  manager: Pick<BranchManagerProfile, 'fullName' | 'role' | 'clinicName'>;
  initials: string;
  activeTab?: string;
  onClose: () => void;
  onNavigate: (tabKey: string) => void;
  onLogout: () => void;
}

const DRAWER_WIDTH = Math.min(300, Dimensions.get('window').width * 0.8);

/**
 * Left drawer opened by the ☰ button.
 * Menu items = the tabs in your nav config, so it always matches the bottom bar.
 */
const SideMenu = ({ visible, manager, initials, activeTab, onClose, onNavigate, onLogout }: Props) => {
  const { colors, isDark, setMode } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { tabs } = useNavConfig();

  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start(
        ({ finished }) => finished && setMounted(false),
      );
    }
  }, [visible, progress]);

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
        <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
          {/* Header */}
          <View style={styles.head}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>
                {manager.fullName}
              </Text>
              <Text style={styles.sub} numberOfLines={1}>
                {manager.role} · {manager.clinicName}
              </Text>
            </View>
          </View>

          {/* Tabs from nav config */}
          <ScrollView style={styles.flex}>
            {tabs.map(tab => {
              const Icon = ICON_REGISTRY[tab.icon] ?? GridIcon;
              const active = tab.key === activeTab;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => onNavigate(tab.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [styles.item, (active || pressed) && styles.itemActive]}
                >
                  <Icon
                    color={active ? colors.primarySoftText : colors.text}
                    size={20}
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                  <Text style={[styles.itemLabel, active && styles.itemLabelActive]}>{tab.label}</Text>
                </Pressable>
              );
            })}

            {/* Theme switch */}
            <View style={styles.divider} />
            <View style={styles.item}>
              <MoonIcon color={colors.text} size={20} />
              <Text style={[styles.itemLabel, styles.flex]}>Dark mode</Text>
              <Switch
                value={isDark}
                onValueChange={value => setMode(value ? 'dark' : 'light')}
                trackColor={{ true: colors.buttonBackground, false: colors.border }}
                thumbColor={colors.surface}
                accessibilityLabel="Dark mode"
              />
            </View>
          </ScrollView>

          {/* Logout */}
          <Pressable onPress={onLogout} accessibilityRole="button" style={styles.item}>
            <LogoutIcon color={colors.error} size={20} />
            <Text style={[styles.itemLabel, styles.logout]}>Log out</Text>
          </Pressable>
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
      paddingHorizontal: 12,
      paddingVertical: 16,
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 8,
      paddingBottom: 20,
      marginBottom: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: c.primarySoftText, fontSize: 18, fontWeight: '700' },
    name: { fontSize: 16, fontWeight: '700', color: c.text },
    sub: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 48,
      paddingHorizontal: 12,
      borderRadius: 12,
    },
    itemActive: { backgroundColor: c.primarySoft },
    itemLabel: { fontSize: 15, fontWeight: '500', color: c.text },
    itemLabelActive: { color: c.primarySoftText, fontWeight: '700' },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginVertical: 8,
      marginHorizontal: 8,
    },
    logout: { color: c.error },
  });

export default memo(SideMenu);
