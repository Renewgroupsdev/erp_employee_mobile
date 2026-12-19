import React, { memo, useCallback, useLayoutEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../shared/alert';
import { AppButton } from '../../../shared/components';
import BarcodeIcon from '../../../shared/icons/BarcodeIcon';
import { CheckIcon, CloseIcon } from '../../../shared/icons/Icons';
import QtyStepper from '../../inventory/view/components/QtyStepper';
import { MODE_LABEL } from '../service/qrScanner';
import { ScannedItem, useQrScanner } from '../viewmodel/useQrScanner';

const keyOf = (i: ScannedItem) => i.id;

/**
 * Barcode scanner for stock work: scan product codes one after another, tick the ones you want,
 * then "Inward" (top right) opens the purchase order that holds them, with those products already selected.
 * Content is shown as text only: never opened.
 */
const QrScannerScreen = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { mode, items, selected, toggle, setAll, setQty, scanning, message, scan, remove, clear } = useQrScanner();

  const label = MODE_LABEL[mode];
  const picked = useMemo(() => items.filter(i => selected.includes(i.id)), [items, selected]);
  const units = useMemo(() => items.reduce((n, i) => n + i.qty, 0), [items]);
  const allOn = items.length > 0 && selected.length === items.length;

  // Purchase Management opens on the Purchase Orders tab with the ticked codes; the user picks the PO to inward there
  const goInward = useCallback(() => {
    if (picked.length === 0) {
      return;
    }
    (navigation.navigate as (r: string, p?: object) => void)('Inventory', { tab: 'purchases', at: Date.now(), scanned: picked.flatMap(i => Array<string>(i.qty).fill(i.value)) });
  }, [picked, navigation]);

  // Header right: Inward (enabled only when something is ticked)
  const canGo = picked.length > 0;
  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Scan Products',
      // eslint-disable-next-line react/no-unstable-nested-components
      headerRight: () => (
        <Pressable
          onPress={goInward}
          disabled={!canGo}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canGo }}
          accessibilityLabel="Inward the selected products"
          hitSlop={8}
          style={({ pressed }) => [styles.inward, !canGo && styles.inwardOff, pressed && styles.pressed]}
        >
          <Text style={styles.inwardText}>Inward{picked.length ? ` (${picked.length})` : ''}</Text>
        </Pressable>
      ),
    });
  }, [navigation, goInward, canGo, picked.length, styles]);

  const confirmClear = useCallback(() => {
    AppAlert.show('Clear all?', `Remove all ${items.length} scanned results?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: clear },
    ]);
  }, [items.length, clear]);

  const renderItem = useCallback(
    ({ item, index }: { item: ScannedItem; index: number }) => {
      const on = selected.includes(item.id);
      return (
        <Pressable
          onPress={() => toggle(item.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: on }}
          style={[styles.card, on && styles.cardOn]}
        >
          <View style={[styles.checkbox, on && styles.checkboxOn]}>{on ? <CheckIcon color={colors.onPrimary} size={14} /> : null}</View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>
              {label} {index + 1}  ·  {item.format.toUpperCase()}
            </Text>
            <Text style={styles.cardValue} selectable>{item.value}</Text>
          </View>
          <QtyStepper value={item.qty} min={1} label="scanned quantity" onChange={v => setQty(item.id, v)} />
          <Pressable onPress={() => remove(item.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${label} ${index + 1}`} style={styles.delete}>
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        </Pressable>
      );
    },
    [styles, colors.textSecondary, colors.onPrimary, remove, label, selected, toggle, setQty],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        {scanning ? <ActivityIndicator style={styles.spinner} color={colors.primary} /> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <View style={styles.countRow}>
          <Text style={styles.count}>Scanned {label} Data ({items.length} · {units} units)</Text>
          {items.length > 0 ? (
            <View style={styles.links}>
              <Pressable onPress={() => setAll(!allOn)} hitSlop={8} accessibilityRole="button" style={styles.clear}>
                <Text style={styles.selectText}>{allOn ? 'Unselect all' : 'Select all'}</Text>
              </Pressable>
              <Pressable onPress={confirmClear} hitSlop={8} accessibilityRole="button" style={styles.clear}>
                <Text style={styles.clearText}>Clear All</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
        {items.length > 0 ? <Text style={styles.hint}>Tick the products to receive, then tap Inward at the top right.</Text> : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={keyOf}
        extraData={selected}
        renderItem={renderItem}
        contentContainerStyle={items.length === 0 ? styles.emptyGrow : styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <BarcodeIcon color={colors.textSecondary} size={44} />
            <Text style={styles.emptyTitle}>No {label.toLowerCase()}s scanned yet</Text>
            <Text style={styles.emptySub}>Tap "Scan {label}" below. Each scan is added to this list. Scanning the same code again adds 1 to its quantity.</Text>
          </View>
        }
      />

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <AppButton title={scanning ? 'Scanning…' : `Scan ${label}`} onPress={scan} disabled={scanning} />
      </View>

    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    inward: { minWidth: 76, height: 34, paddingHorizontal: 14, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    inwardOff: { opacity: 0.45 },
    inwardText: { fontSize: 13, fontWeight: '800', color: c.primary },
    pressed: { opacity: 0.85 },
    top: { padding: 16, gap: 10 },
    spinner: { alignSelf: 'center' },
    message: { fontSize: 13, color: c.error, backgroundColor: c.errorBackground, padding: 10, borderRadius: 10, overflow: 'hidden' },
    countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    count: { flex: 1, fontSize: 16, fontWeight: '700', color: c.text },
    links: { flexDirection: 'row', gap: 6 },
    clear: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 6 },
    clearText: { fontSize: 13.5, fontWeight: '700', color: c.error },
    selectText: { fontSize: 13.5, fontWeight: '700', color: c.primary },
    hint: { fontSize: 12.5, color: c.textSecondary },
    list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
    emptyGrow: { flexGrow: 1 },
    card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border },
    cardOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
    checkboxOn: { backgroundColor: c.primary, borderColor: c.primary },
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
