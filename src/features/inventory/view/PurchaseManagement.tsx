import React, { memo, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { GridIcon } from '../../../shared/icons/Icons';
import { PurchaseRow, PurchaseTab, RowAction } from '../model/purchase.types';
import { AppAlert } from '../../../shared/alert';
import { PurchaseFlowService } from '../service/purchaseFlowService';
import { PurchaseService } from '../service/purchaseService';
import { ResourceApi } from '../viewmodel/useResourceList';
import PurchaseCard from './components/PurchaseCard';
import ResourceList from './components/ResourceList';

/**
 * Purchase Management: the tab strip, the tab's toggle (GRN / Batch-wise, Stock / Transfers) and the list below.
 * Tabs, stats, filters and records are all served by the API (service/purchaseService.ts).
 */
interface Props {
  onAction?: (action: PurchaseTab['action']) => void;
  /** Barcodes from the scanner: the Purchase Orders tab opens and the chosen PO is inwarded with them */
  scanned?: string[];
  onClearScanned?: () => void;
}

const PurchaseManagement = ({ onAction, scanned, onClearScanned }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [tabs, setTabs] = useState<PurchaseTab[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tabKey, setTabKey] = useState('');
  const [views, setViews] = useState<Record<string, string>>({});
  const navigation = useNavigation();
  const [reloadKey, setReloadKey] = useState(0);
  // Buttons that need a confirmation (approve, reject, cancel ...): the server says what to ask
  const [ask, setAsk] = useState<{ id: string; action: RowAction } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError(null);
    PurchaseService.tabs(c.signal)
      .then(t => {
        if (!c.signal.aborted) {
          setTabs(t);
          setTabKey(k => k || t[0]?.key || '');
        }
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load the tabs.');
        }
      })
      .finally(() => {
        if (!c.signal.aborted) {
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [attempt]);

  // Coming from the scanner: show the Purchase Orders tab
  const hasScan = !!scanned?.length;
  useEffect(() => {
    if (hasScan && tabs.some(t => t.key === 'orders')) {
      setTabKey('orders');
    }
  }, [hasScan, scanned, tabs]);

  const tab = tabs.find(t => t.key === tabKey) ?? tabs[0];
  const view = tab ? views[tab.key] ?? tab.views[0]?.key : undefined;
  const action = tab?.action ?? null;
  // The tab's main button (Create Purchase Request ...) is drawn in the screen header
  useEffect(() => onAction?.(action), [action, onAction]);

  const api = useMemo<ResourceApi<PurchaseRow> | null>(
    () => (tab ? { list: (q, signal) => PurchaseService.list(tab.key, view, q, signal), remove: async () => undefined } : null),
    [tab, view],
  );

  const go = (route: string, params?: object) => (navigation.navigate as (r: string, p?: object) => void)(route, params);
  const run = async (id: string, act: RowAction, why?: string) => {
    if (!tab || busy) {
      return;
    }
    setBusy(true);
    try {
      await PurchaseFlowService.act(tab.key, id, act.key, why);
      setAsk(null);
      setReloadKey(k => k + 1);
    } catch (e) {
      AppAlert.show('Could not ' + act.label.toLowerCase(), e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };
  const onRowAction = (item: PurchaseRow, key: string) => {
    if (key === 'view' && tab) {
      go('PurchaseDetail', { tab: tab.key, id: item.id });
    } else if (key === 'inward') {
      go('PurchaseInward', { orderId: item.id, scanned: hasScan ? scanned : undefined });
    } else {
      const picked = item.actions?.find(x => x.key === key);
      if (picked?.screen && tab) {
        go(picked.screen, { tab: tab.key, id: item.id });
      } else if (picked?.confirm) {
        setReason('');
        setAsk({ id: item.id, action: picked });
      } else if (picked) {
        run(item.id, picked);
      }
    }
  };
  const confirmAsk = () => {
    if (!ask) {
      return;
    }
    if (ask.action.confirm?.reason === 'required' && !reason.trim()) {
      AppAlert.show('Reason needed', 'Write the reason first.');
      return;
    }
    run(ask.id, ask.action, reason);
  };

  if (loading) {
    return <ActivityIndicator style={styles.loader} color={colors.primary} />;
  }
  if (error || !tab || !api) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorTitle}>Could not load Purchase Management</Text>
        <Text style={styles.errorText}>{error ?? 'No tabs were sent by the server.'}</Text>
        <Pressable onPress={() => setAttempt(a => a + 1)} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map((t, i) => {
            const on = t.key === tab.key;
            const Icon = ICON_REGISTRY[t.icon] ?? GridIcon;
            return (
              <Pressable key={t.key} onPress={() => setTabKey(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
                <View style={[styles.tabNo, on && styles.tabNoOn]}><Text style={[styles.tabNoText, on && styles.tabNoTextOn]}>{i + 1}</Text></View>
                <Icon color={on ? colors.onPrimary : colors.textSecondary} size={16} />
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
                {t.badge > 0 ? (
                  <View style={styles.badge}><Text style={styles.badgeText}>{t.badge}</Text></View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {hasScan && tab.key === 'orders' ? (
        <View style={styles.scanBar}>
          <View style={styles.flex}>
            <Text style={styles.scanTitle}>{scanned?.length} scanned code(s) ready</Text>
            <Text style={styles.scanSub}>Tap Inward on the purchase order to receive them. Matching products are selected for you.</Text>
          </View>
          <Pressable onPress={onClearScanned} accessibilityRole="button" hitSlop={8}><Text style={styles.scanClear}>Clear</Text></Pressable>
        </View>
      ) : null}

      {tab.views.length ? (
        <View style={styles.segment}>
          {tab.views.map(v => {
            const on = v.key === view;
            return (
              <Pressable key={v.key} onPress={() => setViews(prev => ({ ...prev, [tab.key]: v.key }))} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.segItem, on && styles.segItemOn]}>
                <Text style={[styles.segText, on && styles.segTextOn]}>{v.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ResourceList<PurchaseRow>
        key={`${tab.key}:${view ?? ''}:${reloadKey}`}
        api={api}
        noun={tab.noun}
        searchPlaceholder={tab.searchPlaceholder}
        renderCard={item => <PurchaseCard item={item} onAction={onRowAction} />}
      />

      <Modal visible={!!ask} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setAsk(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{ask?.action.confirm?.title || `${ask?.action.label} ${ask?.id}?`}</Text>
            {ask?.action.confirm?.message ? <Text style={styles.dialogText}>{ask.action.confirm.message}</Text> : null}
            {ask?.action.confirm?.reason !== 'none' ? (
              <TextInput value={reason} onChangeText={setReason} placeholder={ask?.action.confirm?.reason === 'required' ? 'Reason (required)' : 'Reason (optional)'} placeholderTextColor={colors.placeholder} multiline maxLength={200} style={styles.reason} />
            ) : null}
            <View style={styles.dialogRow}>
              <Pressable onPress={() => setAsk(null)} accessibilityRole="button" style={[styles.dialogBtn, styles.dialogGhost]}>
                <Text style={styles.dialogGhostText}>Back</Text>
              </Pressable>
              <Pressable onPress={confirmAsk} disabled={busy} accessibilityRole="button" style={[styles.dialogBtn, ask?.action.tone === 'red' ? styles.dialogDanger : styles.dialogOk]}>
                {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.dialogDangerText}>{ask?.action.label}</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    loader: { paddingVertical: 64 },
    error: { alignItems: 'center', gap: 8, paddingVertical: 64, paddingHorizontal: 32 },
    errorTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    errorText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    retry: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { fontSize: 13, fontWeight: '800', color: c.buttonText },
    tabBar: { backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    tabs: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.primarySoft },
    tabOn: { backgroundColor: c.primary },
    tabNo: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    tabNoOn: { backgroundColor: 'rgba(255,255,255,0.25)' },
    tabNoText: { fontSize: 11, fontWeight: '800', color: c.primary },
    tabNoTextOn: { color: c.onPrimary },
    tabText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    tabTextOn: { color: c.onPrimary },
    badge: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.error },
    badgeText: { fontSize: 11, fontWeight: '800', color: c.onPrimary },
    segment: { flexDirection: 'row', alignSelf: 'center', marginTop: 12, padding: 4, borderRadius: 20, backgroundColor: c.primarySoft },
    segItem: { minWidth: 96, height: 34, paddingHorizontal: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    segItemOn: { backgroundColor: c.surface },
    segText: { fontSize: 13, fontWeight: '800', color: c.textSecondary },
    segTextOn: { color: c.primary },
    scanBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: c.primarySoft, borderWidth: 1, borderColor: c.primary },
    scanTitle: { fontSize: 13.5, fontWeight: '800', color: c.primary },
    scanSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    scanClear: { fontSize: 13, fontWeight: '800', color: c.error },
    modalWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: c.overlay },
    dialog: { width: '100%', maxWidth: 420, padding: 20, gap: 12, borderRadius: 20, backgroundColor: c.surface },
    dialogTitle: { fontSize: 18, fontWeight: '800', color: c.text },
    dialogText: { fontSize: 13.5, color: c.textSecondary, lineHeight: 19 },
    reason: { minHeight: 90, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground, color: c.text, textAlignVertical: 'top' },
    dialogRow: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
    dialogBtn: { minWidth: 100, height: 42, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    dialogGhost: { backgroundColor: c.subtleBackground },
    dialogGhostText: { fontWeight: '800', color: c.textSecondary },
    dialogDanger: { backgroundColor: c.error },
    dialogOk: { backgroundColor: c.primary },
    dialogDangerText: { fontWeight: '800', color: c.onPrimary },
  });

export default memo(PurchaseManagement);
