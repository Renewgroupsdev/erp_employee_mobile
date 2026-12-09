import React, { memo, useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../shared/alert';
import { AppButton } from '../../../shared/components';
import { CloseIcon } from '../../../shared/icons/Icons';
import QrIcon from '../../../shared/icons/QrIcon';
import { ScannedItem, useQrScanner } from '../viewmodel/useQrScanner';

const keyOf = (i: ScannedItem) => String(i.id);

/** Scan QR codes one after another. Results stay in the list. Content is shown as text only: never opened. */
const QrScannerScreen = () => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { items, scanning, message, scan, remove, clear } = useQrScanner();

  const confirmClear = useCallback(() => {
    AppAlert.show('Clear all?', `Remove all ${items.length} scanned results?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: clear },
    ]);
  }, [items.length, clear]);

  const renderItem = useCallback(
    ({ item, index }: { item: ScannedItem; index: number }) => (
      <View style={styles.card}>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>QR {index + 1}</Text>
          <Text style={styles.cardValue} selectable>{item.value}</Text>
        </View>
        <Pressable
          onPress={() => remove(item.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Delete QR ${index + 1}`}
          style={styles.delete}
        >
          <CloseIcon color={colors.textSecondary} size={18} />
        </Pressable>
      </View>
    ),
    [styles, colors.textSecondary, remove],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <AppButton title={scanning ? 'Scanning…' : 'Scan QR Code'} onPress={scan} disabled={scanning} />
        {scanning ? <ActivityIndicator style={styles.spinner} color={colors.primary} /> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}

        <View style={styles.countRow}>
          <Text style={styles.count}>Scanned QR Data ({items.length})</Text>
          {items.length > 0 ? (
            <Pressable onPress={confirmClear} hitSlop={8} accessibilityRole="button" style={styles.clear}>
              <Text style={styles.clearText}>Clear All</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={keyOf}
        renderItem={renderItem}
        contentContainerStyle={items.length === 0 ? styles.emptyGrow : styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <QrIcon color={colors.textSecondary} size={44} />
            <Text style={styles.emptyTitle}>No QR codes scanned yet</Text>
            <Text style={styles.emptySub}>Tap "Scan QR Code" to start. Each scan is added to this list.</Text>
          </View>
        }
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    top: { padding: 16, gap: 12 },
    spinner: { alignSelf: 'center' },
    message: { fontSize: 13, color: c.error, backgroundColor: c.errorBackground, padding: 10, borderRadius: 10, overflow: 'hidden' },
    countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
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
  });

export default memo(QrScannerScreen);
