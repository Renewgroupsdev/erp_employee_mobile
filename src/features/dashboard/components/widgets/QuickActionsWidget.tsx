import React, { memo, useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { MainTabParamList } from '../../../../navigation/types';
import { GridIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint } from '../common/styleUtils';
import { QuickAction, WidgetProps } from '../../types/DashboardTypes';
import { runQuickAction } from '../../utils/runQuickAction';
import { useQuickActions } from '../../viewmodel/useQuickActions';

/** Two lines at the normal size would break a word like "appointment" in the middle */
const hasLongWord = (label: string) => label.includes(' ') && label.split(' ').some(w => w.length > 9);

/**
 * QUICK_ACTIONS: colored tiles that open a tab or a screen. The list comes from the dashboard API (useQuickActions).
 * Each tile: glowing icon badge, label, chevron dot, soft tinted corner.
 */
const QuickActionsWidget = ({ widget }: WidgetProps<'QUICK_ACTIONS'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  const open = useCallback(
    (action: QuickAction) => runQuickAction(action, tab => navigation.navigate(tab)),
    [navigation],
  );

  const actions = useQuickActions();
  const columns = widget.settings.columns ?? 2;
  const compact = columns > 2;
  const basis = columns === 4 ? styles.basis4 : columns === 3 ? styles.basis3 : styles.basis2;

  const tiles = (
    <>
      {actions.map(action => {
        const Icon = ICON_REGISTRY[action.icon] ?? GridIcon;
        const tint = getTint(colors, action.tint ?? 'primary');

        if (compact) {
          // Small tile: icon badge over the label (like an app grid)
          return (
            <Pressable
              key={action.key}
              onPress={() => open(action)}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                styles.tile,
                styles.compactTile,
                basis,
                cardShadow(colors, isDark, false),
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.compactInner, { backgroundColor: tint.tile }]}>
                <View style={[styles.badge, { backgroundColor: tint.fg, shadowColor: tint.fg }]}>
                  <Icon color={colors.card} size={19} strokeWidth={2.2} />
                </View>
                <Text style={styles.compactLabel} numberOfLines={1} adjustsFontSizeToFit>
                  {action.label}
                </Text>
              </View>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={action.key}
            onPress={() => open(action)}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [
              styles.tile,
              basis,
              cardShadow(colors, isDark, false),
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.inner}>
              <View style={[styles.blob, { backgroundColor: tint.tile }]} pointerEvents="none" />
              <View
                style={[styles.badge, { backgroundColor: tint.fg, shadowColor: tint.fg }]}
              >
                <Icon color={colors.card} size={20} strokeWidth={2.2} />
              </View>
              <Text style={[styles.label, hasLongWord(action.label) && styles.labelSmall]} numberOfLines={action.label.includes(' ') ? 2 : 1} adjustsFontSizeToFit>
                {action.label}
              </Text>
              <View style={[styles.dot, { backgroundColor: tint.bg }]}>
                <Text style={[styles.chevron, { color: tint.fg }]}>›</Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </>
  );

  if (!widget.settings.scrollable || !actions.length) {
    return tiles;
  }

  // Own scroll panel: full width inside the dashboard's wrapping grid, tiles wrap inside it
  return (
    <View style={[styles.panel, { height: widget.settings.maxHeight ?? 260 }]}>
      <ScrollView
        style={styles.panelScroll}
        nestedScrollEnabled
        scrollEnabled
        bounces
        alwaysBounceVertical
        showsVerticalScrollIndicator
        persistentScrollbar
        contentContainerStyle={styles.panelContent}
      >
        {tiles}
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    panel: { width: '100%', overflow: 'hidden' },
    panelScroll: { flex: 1 },
    panelContent: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      paddingHorizontal: 2,
      paddingTop: 2,
      paddingBottom: 8,
    },
    basis2: { flexBasis: '47%' },
    basis3: { flexBasis: '30%' },
    basis4: { flexBasis: '21%' },
    compactTile: { borderRadius: 16 },
    compactInner: {
      overflow: 'hidden',
      borderRadius: 16,
      alignItems: 'center',
      gap: 7,
      paddingVertical: 11,
      paddingHorizontal: 4,
    },
    compactLabel: { fontSize: 11, fontWeight: '700', color: c.text, textAlign: 'center' },
    tile: {
      flexGrow: 1,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
    inner: {
      overflow: 'hidden',
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 12,
    },
    blob: { position: 'absolute', top: -30, right: -30, width: 84, height: 84, borderRadius: 42 },
    badge: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      shadowOpacity: isDark ? 0 : 0.35,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: isDark ? 0 : 3,
    },
    label: { flex: 1, fontSize: 14, fontWeight: '700', color: c.text },
    labelSmall: { fontSize: 12 },
    dot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    chevron: { fontSize: 16, fontWeight: '800', lineHeight: 17, marginLeft: 1 },
  });

export default memo(QuickActionsWidget);
