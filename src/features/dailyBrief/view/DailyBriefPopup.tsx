import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { useNavConfig } from '../../../navigation/dynamic/navConfigStore';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { BellIcon, ChevronRightIcon, ClockIcon, WarningIcon } from '../../../shared/icons/Icons';
import { useDeadline } from '../../../shared/ui/deadline';
import { getTint } from '../../../shared/ui/tint';
import GradientFill from '../../chat/view/components/GradientFill';
import { getGreeting } from '../../dashboard/model/dashboard.utils';
import { useSessionUser } from '../../login/model/sessionUser';
import { BriefItem, BriefTarget, targetParams } from '../model/dailyBrief';
import { useDailyBrief } from '../viewmodel/useDailyBrief';

const ROW_DELAY = 70;

/** Popup on the dashboard: what needs the user now. A tap on a row opens its screen. */
const DailyBriefPopup = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation<{ navigate: (tab: string) => void }>();
  const { height } = useWindowDimensions();
  const user = useSessionUser();
  const { visible, brief, close } = useDailyBrief();
  const items = brief?.items ?? [];
  const { tabs: tabList } = useNavConfig();
  const tabs = useMemo(() => tabList.map(t => t.key), [tabList]);
  const [mounted, setMounted] = useState(false);
  const card = useRef(new Animated.Value(0)).current;
  const bell = useRef(new Animated.Value(0)).current;
  /** Opened after the popup is gone: two animations at once flicker */
  const next = useRef<BriefTarget | null>(null);

  const open = useCallback(
    (target: BriefTarget) => {
      if (target.route) {
        (NavigationService.navigate as (route: string, params?: object) => void)(Routes[target.route], targetParams(target));
      } else if (target.tab && tabs.includes(target.tab)) {
        navigation.navigate(target.tab);
      }
    },
    [navigation, tabs],
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      card.setValue(0);
      bell.setValue(0);
      Animated.parallel([
        Animated.spring(card, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
        Animated.timing(bell, { toValue: 1, duration: 1100, delay: 250, easing: Easing.linear, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.timing(card, { toValue: 0, duration: 160, useNativeDriver: true }).start(({ finished }) => {
        if (!finished) {
          return;
        }
        setMounted(false);
        const target = next.current;
        next.current = null;
        if (target) {
          open(target);
        }
      });
    }
  }, [visible, card, bell, open]);

  const choose = useCallback(
    (target: BriefTarget) => {
      next.current = target;
      close();
    },
    [close],
  );

  // Never lock the user in: without a row that opens something the popup can always be closed
  const locked = brief?.locked === true && items.some(i => i.target?.route || (i.target?.tab && tabs.includes(i.target.tab)));
  const dismiss = locked ? undefined : close;

  const name = brief?.title ?? (user?.name ?? '').trim();
  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={dismiss}>
      <Animated.View style={[styles.backdrop, { opacity: card.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessible={false} />
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              transform: [
                { translateY: card.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
                { scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
              ],
            },
          ]}
        >
          <View style={styles.head}>
            <GradientFill />
            <View style={[styles.bubble, styles.bubbleBig]} />
            <View style={[styles.bubble, styles.bubbleSmall]} />
            <View style={styles.bellWrap}>
              <Animated.View
                style={{
                  transform: [{
                    rotate: bell.interpolate({
                      inputRange: [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1],
                      outputRange: ['0deg', '18deg', '-16deg', '12deg', '-8deg', '4deg', '0deg'],
                    }),
                  }],
                }}
              >
                <BellIcon color={colors.onPrimary} size={26} strokeWidth={2} />
              </Animated.View>
            </View>
            <View style={styles.flex}>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              {name ? <Text style={styles.name} numberOfLines={1} accessibilityRole="header">{name}</Text> : null}
              <Text style={styles.summary}>
                {brief?.subtitle ?? (items.length === 1 ? '1 thing needs you today' : `${items.length} things need you today`)}
              </Text>
            </View>
          </View>

          {brief?.message ? (
            <View style={styles.warning}>
              <WarningIcon color={colors.error} size={18} strokeWidth={2.2} />
              <Text style={styles.warningText}>{brief.message}</Text>
            </View>
          ) : null}

          <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={styles.rows} showsVerticalScrollIndicator={false}>
            {items.map((item, i) => (
              <Row key={item.key} item={item} index={i} onPress={choose} />
            ))}
          </ScrollView>

          {locked ? null : (
            <Pressable onPress={close} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <Text style={styles.buttonText}>{brief?.button ?? 'Got it'}</Text>
            </Pressable>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

/** One row: slides in after the row above it */
const Row = memo(({ item, index, onPress }: { item: BriefItem; index: number; onPress: (target: BriefTarget) => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { target } = item;
  const limit = useDeadline(item.deadline);
  const tint = getTint(colors, item.tint);
  const Icon = ICON_REGISTRY[item.icon] ?? BellIcon;
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 280,
      delay: 140 + index * ROW_DELAY,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim, index]);

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      <Pressable
        onPress={target ? () => onPress(target) : undefined}
        disabled={!target}
        accessibilityRole={target ? 'button' : 'text'}
        accessibilityLabel={[item.count, item.title, item.text, limit?.left].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.row, { backgroundColor: tint.tile }, pressed && styles.pressed]}
      >
        <View style={[styles.icon, { backgroundColor: tint.bg }]}>
          <Icon color={tint.fg} size={20} strokeWidth={2.1} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          {item.text ? <Text style={styles.text} numberOfLines={2}>{item.text}</Text> : null}
          {limit ? (
            <View style={[styles.limit, limit.urgent && styles.limitUrgent]}>
              <ClockIcon color={limit.urgent ? colors.error : colors.warningText} size={13} strokeWidth={2.4} />
              <Text style={[styles.limitText, limit.urgent && styles.limitTextUrgent]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{`${limit.left} · ${limit.until}`}</Text>
            </View>
          ) : null}
        </View>
        {item.count ? (
          <View style={[styles.count, { backgroundColor: tint.fg }]}>
            <Text style={styles.countText}>{item.count > 99 ? '99+' : item.count}</Text>
          </View>
        ) : null}
        {target ? <ChevronRightIcon color={tint.fg} size={16} strokeWidth={2.4} /> : null}
      </Pressable>
    </Animated.View>
  );
});

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, backgroundColor: c.overlay },
    card: {
      width: '100%',
      maxWidth: 400,
      borderRadius: 28,
      overflow: 'hidden',
      backgroundColor: c.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      elevation: 14,
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 22, overflow: 'hidden' },
    bubble: { position: 'absolute', borderRadius: 999, backgroundColor: c.headerCardBg },
    bubbleBig: { width: 150, height: 150, right: -46, top: -66 },
    bubbleSmall: { width: 84, height: 84, right: 48, bottom: -52 },
    bellWrap: {
      width: 56,
      height: 56,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.headerButtonBg,
      borderWidth: 1,
      borderColor: c.headerButtonBorder,
    },
    greeting: { fontSize: 13, color: c.onPrimaryMuted },
    name: { fontSize: 19, fontWeight: '800', color: c.onPrimary, letterSpacing: -0.2 },
    summary: { marginTop: 3, fontSize: 13, fontWeight: '600', color: c.onPrimary },
    warning: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 16, padding: 12, borderRadius: 14, backgroundColor: c.errorBackground },
    warningText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: c.error },
    limit: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, marginTop: 6, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, backgroundColor: c.warningIconBackground },
    limitUrgent: { backgroundColor: c.errorBackground },
    limitText: { flexShrink: 1, fontSize: 11.5, fontWeight: '800', color: c.warningText },
    limitTextUrgent: { color: c.error },
    rows: { padding: 16, gap: 10 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 18 },
    icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 14.5, fontWeight: '700', color: c.text },
    text: { marginTop: 2, fontSize: 12.5, color: c.textSecondary },
    count: { minWidth: 28, height: 28, paddingHorizontal: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 13, fontWeight: '800', color: c.surface },
    button: { marginHorizontal: 16, marginBottom: 16, minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    buttonText: { fontSize: 15, fontWeight: '700', color: c.buttonText },
    pressed: { opacity: 0.75 },
  });

export default memo(DailyBriefPopup);
