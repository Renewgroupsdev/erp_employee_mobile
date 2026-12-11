import React, { memo, useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../shared/alert';
import { AppButton } from '../../../shared/components';
import { CloseIcon } from '../../../shared/icons/Icons';
import BarcodeIcon from '../../../shared/icons/BarcodeIcon';
import QrIcon from '../../../shared/icons/QrIcon';
import { MODE_LABEL, ScanMode } from '../service/qrScanner';
import { ScannedItem, useQrScanner } from '../viewmodel/useQrScanner';

const keyOf = (i: ScannedItem) => String(i.id);
const MODES: ScanMode[] = ['qr', 'barcode'];

/**
 * Scan QR codes or barcodes one after another (choose the type at the top, scan button at the bottom).
 * Each type keeps its own list. Content is shown as text only: never opened.
 */
const QrScannerScreen = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { mode, changeMode, items, scanning, message, scan, remove, clear } = useQrScanner();

  const label = MODE_LABEL[mode];
  const shown = useMemo(() => items.filter(i => i.mode === mode), [items, mode]);
  const ModeIcon = mode === 'qr' ? QrIcon : BarcodeIcon;

  const confirmClear = useCallback(() => {
    AppAlert.show('Clear all?', `Remove all ${shown.length} scanned ${label} results?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: () => shown.forEach(i => remove(i.id)) },
    ]);
  }, [shown, label, remove]);

  const renderItem = useCallback(
    ({ item, index }: { item: ScannedItem; index: number }) => (
      <View style={styles.card}>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>
            {label} {index + 1}
            {item.mode === 'barcode' ? `  ·  ${item.format.toUpperCase()}` : ''}
          </Text>
          <Text style={styles.cardValue} selectable>{item.value}</Text>
        </View>
        <Pressable
          onPress={() => remove(item.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${label} ${index + 1}`}
          style={styles.delete}
        >
          <CloseIcon color={colors.textSecondary} size={18} />
        </Pressable>
      </View>
    ),
    [styles, colors.textSecondary, remove, label],
  );

  return (
    <View style={styles.screen}>
      {/* Header: choose what to scan */}
      <View style={styles.switcher}>
        {MODES.map(m => {
          const on = m === mode;
          const Icon = m === 'qr' ? QrIcon : BarcodeIcon;
          return (
            <Pressable
              key={m}
              onPress={() => changeMode(m)}
              disabled={scanning}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.option, on && styles.optionOn]}
            >
              <Icon color={on ? colors.onPrimary : colors.textSecondary} size={20} />
              <Text style={[styles.optionText, on && styles.optionTextOn]}>{m === 'qr' ? 'QR Code' : 'Barcode'}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.top}>
        {scanning ? <ActivityIndicator style={styles.spinner} color={colors.primary} /> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <View style={styles.countRow}>
          <Text style={styles.count}>Scanned {label} Data ({shown.length})</Text>
          {shown.length > 0 ? (
            <Pressable onPress={confirmClear} hitSlop={8} accessibilityRole="button" style={styles.clear}>
              <Text style={styles.clearText}>Clear All</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={shown}
        keyExtractor={keyOf}
        renderItem={renderItem}
        contentContainerStyle={shown.length === 0 ? styles.emptyGrow : styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ModeIcon color={colors.textSecondary} size={44} />
            <Text style={styles.emptyTitle}>No {label.toLowerCase()}s scanned yet</Text>
            <Text style={styles.emptySub}>Tap "Scan {label}" below. Each scan is added to this list.</Text>
          </View>
        }
      />

      {/* Scan button stays at the bottom */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <AppButton title={scanning ? 'Scanning…' : `Scan ${label}`} onPress={scan} disabled={scanning} />
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    switcher: {
      flexDirection: 'row',
      margin: 16,
      marginBottom: 0,
      padding: 4,
      gap: 4,
      borderRadius: 16,
      backgroundColor: c.subtleBackground,
    },
    option: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 12 },
    optionOn: { backgroundColor: c.primary },
    optionText: { fontSize: 14, fontWeight: '700', color: c.textSecondary },
    optionTextOn: { color: c.onPrimary },
    top: { padding: 16, gap: 12 },
    spinner: { alignSelf: 'center' },
    message: { fontSize: 13, color: c.error, backgroundColor: c.errorBackground, padding: 10, borderRadius: 10, overflow: 'hidden' },
    countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    count: { fontSize: 16, fontWeight: '700', color: c.text },
    clear: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 8 },
    clearText: { fontSize: 14, fontWeight: '700', color: c.error },
    list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
    emptyGrow: { flexGrow: 1 },
    card: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border },
    cardBody: { flex: 1, gap: 4 },
    cardTitle: { fontSize: 12, fontWeight: '700', color: c.primary },
    cardValue: { fontSize: 15, color: c.text, lineHeight: 21 },
    delete: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: c.text },
    emptySub: { fontSize: 14, color: c.textSecondary, textAlign: 'center', lineHeight: 20 },
    bottom: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: c.background, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
  });

export default memo(QrScannerScreen);
