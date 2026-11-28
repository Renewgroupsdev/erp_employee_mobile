import React, { memo, useEffect, useRef, useSyncExternalStore } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { AlertIcon, CheckIcon, WarningIcon } from '../icons/Icons';
import { AlertButton, AlertItem, AlertTone, AppAlert } from './AppAlert';

const ICONS = { info: AlertIcon, success: CheckIcon, warning: WarningIcon, danger: WarningIcon };

const useToneColors = (tone: AlertTone) => {
  const { colors: c } = useAppThemeContext();
  switch (tone) {
    case 'danger':
      return { fg: c.error, bg: c.errorBackground };
    case 'warning':
      return { fg: c.warningText, bg: c.warningBackground };
    case 'success':
      return { fg: c.successText, bg: c.successSoft };
    default:
      return { fg: c.primarySoftText, bg: c.primarySoft };
  }
};

const AlertCard = memo(({ item }: { item: AlertItem }) => {
  const styles = useThemedStyles(makeStyles);
  const { fg, bg } = useToneColors(item.tone);
  const Icon = ICONS[item.tone];
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8, tension: 90 }).start();
  }, [anim]);

  // Two buttons sit side by side, three or more stack (cancel goes last)
  const stacked = item.buttons.length > 2;
  const ordered = stacked
    ? [...item.buttons.filter(b => b.style !== 'cancel'), ...item.buttons.filter(b => b.style === 'cancel')]
    : item.buttons;

  const renderButton = (b: AlertButton, i: number) => {
    const kind = b.style ?? 'default';
    return (
      <Pressable
        key={`${b.text}-${i}`}
        onPress={() => AppAlert.close(item, b)}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.btn,
          !stacked && styles.btnFlex,
          kind === 'default' && styles.btnPrimary,
          kind === 'destructive' && styles.btnDanger,
          kind === 'cancel' && styles.btnCancel,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.btnText,
            kind === 'default' && styles.btnTextPrimary,
            kind === 'destructive' && styles.btnTextDanger,
          ]}
          numberOfLines={1}
        >
          {b.text}
        </Text>
      </Pressable>
    );
  };

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: anim,
          transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
        },
      ]}
      accessibilityViewIsModal
    >
      <View style={[styles.iconWrap, { backgroundColor: bg }]}>
        <Icon color={fg} size={26} strokeWidth={2.2} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {item.title}
      </Text>
      {!!item.message && <Text style={styles.message}>{item.message}</Text>}
      <View style={[styles.actions, stacked && styles.actionsStacked]}>{ordered.map(renderButton)}</View>
    </Animated.View>
  );
});

/** Mount once near the app root (inside ThemeProvider) */
const AppAlertHost = () => {
  const styles = useThemedStyles(makeStyles);
  const item = useSyncExternalStore(AppAlert.subscribe, AppAlert.current);
  const last = useRef<AlertItem | undefined>(undefined);
  if (item) {
    last.current = item;
  }
  const shown = item ?? last.current; // keeps the card drawn while the backdrop fades out
  const dismiss = () => {
    if (item?.cancelable) {
      AppAlert.close(item);
    }
  };

  return (
    <Modal
      visible={!!item}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessible={false}
        />
        {shown && <AlertCard key={shown.id} item={shown} />}
      </View>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: c.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 28,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 18,
      borderRadius: 26,
      backgroundColor: c.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      elevation: 12,
      shadowColor: '#000',
      shadowOpacity: 0.18,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 10 },
    },
    iconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: { fontSize: 18, fontWeight: '800', color: c.text, textAlign: 'center', letterSpacing: -0.2 },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textSecondary,
      textAlign: 'center',
      marginTop: 8,
    },
    actions: { flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' },
    actionsStacked: { flexDirection: 'column' },
    btn: {
      minHeight: 46,
      paddingHorizontal: 14,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnFlex: { flex: 1 },
    btnPrimary: { backgroundColor: c.primary },
    btnDanger: { backgroundColor: c.errorBackground },
    btnCancel: { backgroundColor: c.subtleBackground },
    pressed: { opacity: 0.75 },
    btnText: { fontSize: 15, fontWeight: '700', color: c.text },
    btnTextPrimary: { color: c.onPrimary },
    btnTextDanger: { color: c.error },
  });

export default memo(AppAlertHost);
