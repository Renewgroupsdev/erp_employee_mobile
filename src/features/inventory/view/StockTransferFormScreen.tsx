import React, { memo, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BuildingIcon, CloseIcon, RefreshIcon } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { Card, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { PlusIcon, TrashIcon } from '../../leads/view/components/leadIcons';
import { scanCode } from '../../qrscanner/service/qrScanner';
import { EMPTY_TRANSFER_FORM, EMPTY_TRANSFER_LOOKUPS, TransferForm, TransferLine, TransferLookups } from '../model/purchaseFlow.types';
import { PurchaseFlowService } from '../service/purchaseFlowService';
import QtyStepper from './components/QtyStepper';

type Mode = 'manual' | 'scan';
type Picker = 'from' | 'to' | { product: number } | { batch: number };

const BLANK: TransferLine = { productId: '', batchNo: '', qty: 0 };

/**
 * Transfer stock between stores (Stock & Transfer tab). Stock leaves the source now and stays in transit until the receiving store accepts it.
 * Lookups come from GET inventory/purchase/transfers/form; Dispatch does POST inventory/purchase/transfers.
 */
const StockTransferFormScreen = ({ navigation }: ScreenProps<'StockTransferForm'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [lookups, setLookups] = useState<TransferLookups>(EMPTY_TRANSFER_LOOKUPS);
  const [form, setForm] = useState<TransferForm>(EMPTY_TRANSFER_FORM);
  const [mode, setMode] = useState<Mode>('manual');
  const [picker, setPicker] = useState<Picker | null>(null);
  const [scanning, setScanning] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setLoadError(null);
    PurchaseFlowService.transferForm(c.signal)
      .then(d => {
        if (!c.signal.aborted) {
          setLookups(d.lookups);
          setForm(d.values);
        }
      })
      .catch(e => !c.signal.aborted && setLoadError(e instanceof Error ? e.message : 'Could not load the form.'))
      .finally(() => !c.signal.aborted && setLoading(false));
    return () => c.abort();
  }, [attempt]);

  const storeName = (id: string) => lookups.stores.find(s => s.value === id)?.label ?? '';
  /** Stock the chosen From store holds */
  const held = useMemo(() => lookups.batches.filter(b => b.storeId === form.fromId && b.available > 0), [lookups.batches, form.fromId]);
  const productOptions = useMemo(() => lookups.products.filter(p => held.some(b => b.productId === p.value)), [lookups.products, held]);
  const batchesOf = (productId: string) => held.filter(b => b.productId === productId);
  const availableOf = (l: TransferLine) => held.find(b => b.productId === l.productId && b.batchNo === l.batchNo)?.available ?? 0;

  const setLine = (i: number, patch: Partial<TransferLine>) => setForm(p => ({ ...p, lines: p.lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));
  const addLine = () => setForm(p => ({ ...p, lines: [...p.lines, { ...BLANK }] }));
  const removeLine = (i: number) => setForm(p => ({ ...p, lines: p.lines.length > 1 ? p.lines.filter((_, idx) => idx !== i) : [{ ...BLANK }] }));
  const pickProduct = (i: number, productId: string) => {
    const b = batchesOf(productId)[0];
    setLine(i, { productId, batchNo: b?.batchNo ?? '', qty: b ? 1 : 0 });
  };
  const pickBatch = (i: number, batchNo: string) => setLine(i, { batchNo, qty: 1 });
  const changeFrom = (id: string) => setForm(p => ({ ...p, fromId: id, toId: p.toId === id ? '' : p.toId, lines: [{ ...BLANK }] }));

  // Scan: a product code adds 1 unit of its first batch in the From store
  const scan = async () => {
    if (scanning) {
      return;
    }
    if (!form.fromId) {
      AppAlert.show('Select the From store', 'Choose where the stock is sent from, then scan.');
      return;
    }
    setScanning(true);
    const out = await scanCode('barcode');
    setScanning(false);
    if (out.status === 'cancelled') {
      return;
    }
    if (out.status !== 'success') {
      AppAlert.show('Scan', out.status === 'error' ? out.message : 'No code was read. Try again.');
      return;
    }
    const v = out.result.value.toLowerCase();
    const batch = held.find(b => b.batchNo.toLowerCase() === v) ?? held.find(b => lookups.products.find(p => p.value === b.productId)?.code.toLowerCase() === v);
    if (!batch) {
      AppAlert.show('No stock', `Nothing matching ${out.result.value} is in stock at ${storeName(form.fromId)}.`);
      return;
    }
    setForm(prev => {
      const at = prev.lines.findIndex(l => l.productId === batch.productId && l.batchNo === batch.batchNo);
      if (at >= 0) {
        return { ...prev, lines: prev.lines.map((l, i) => (i === at ? { ...l, qty: Math.min(batch.available, l.qty + 1) } : l)) };
      }
      const line = { productId: batch.productId, batchNo: batch.batchNo, qty: 1 };
      const blank = prev.lines.findIndex(l => !l.productId);
      return blank >= 0 ? { ...prev, lines: prev.lines.map((l, i) => (i === blank ? line : l)) } : { ...prev, lines: [...prev.lines, line] };
    });
  };

  const units = form.lines.reduce((n, l) => n + (l.productId ? l.qty : 0), 0);
  const filled = form.lines.filter(l => l.productId).length;
  const errors = {
    from: form.fromId ? '' : 'Select the From store',
    to: !form.toId ? 'Select the To store' : form.toId === form.fromId ? 'To store must be different' : '',
    lines: filled === 0 ? 'Add at least one product' : form.lines.some(l => l.productId && (l.qty < 1 || l.qty > availableOf(l))) ? 'Quantity must be 1 or more and within the stock available' : '',
  };
  const valid = !errors.from && !errors.to && !errors.lines;
  const err = (m: string) => (submitted ? m : '');

  const dispatch = async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await PurchaseFlowService.transfer(form);
      AppAlert.show('Dispatched', `${units} unit(s) are in transit to ${storeName(form.toId)}.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not dispatch', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || loadError) {
    return (
      <SafeAreaView style={styles.center}>
        {loadError ? (
          <>
            <Text style={styles.errorText}>{loadError}</Text>
            <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retry}><Text style={styles.retryText}>Retry</Text></Pressable>
            <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={10}><Text style={styles.closeLink}>Close</Text></Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </SafeAreaView>
    );
  }

  const sheet =
    picker === 'from'
      ? { title: 'From store', options: lookups.stores, selected: form.fromId, set: changeFrom, search: false }
      : picker === 'to'
        ? { title: 'To store', options: lookups.stores.filter(s => s.value !== form.fromId), selected: form.toId, set: (v: string) => setForm(p => ({ ...p, toId: v })), search: false }
        : picker && 'product' in picker
          ? { title: 'Product', options: productOptions.filter(p => !form.lines.some((l, i) => i !== picker.product && l.productId === p.value)), selected: form.lines[picker.product]?.productId ?? '', set: (v: string) => pickProduct(picker.product, v), search: true }
          : picker && 'batch' in picker
            ? { title: 'Batch', options: batchesOf(form.lines[picker.batch]?.productId ?? '').map(b => ({ value: b.batchNo, label: `${b.batchNo} · ${b.available} available` })), selected: form.lines[picker.batch]?.batchNo ?? '', set: (v: string) => pickBatch(picker.batch, v), search: false }
            : null;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}><RefreshIcon color={colors.onPrimary} size={20} /></View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>Transfer Stock</Text>
          <Text style={styles.subtitle} numberOfLines={2}>Stock leaves the source now and stays in transit until the receiving store accepts it</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          <View style={styles.route}>
            <View style={styles.stop}>
              <View style={styles.stopIcon}><BuildingIcon color={colors.onPrimary} size={18} /></View>
              <Text style={styles.stopName} numberOfLines={1}>{storeName(form.fromId) || 'From'}</Text>
            </View>
            <View style={styles.dash} />
            <View style={styles.stop}>
              <View style={[styles.stopIcon, styles.stopTo]}><BuildingIcon color={colors.onPrimary} size={18} /></View>
              <Text style={styles.stopName} numberOfLines={1}>{storeName(form.toId) || 'To'}</Text>
            </View>
            <View style={styles.unitsPill}><Text style={styles.unitsText}>{units} units</Text></View>
          </View>

          <Card>
            <Labeled label="From store" required error={err(errors.from)}>
              <SelectBox value={storeName(form.fromId)} placeholder="Select store" icon="building" invalid={!!err(errors.from)} onPress={() => setPicker('from')} />
            </Labeled>
            <Labeled label="To store" required error={err(errors.to)}>
              <SelectBox value={storeName(form.toId)} placeholder="Select store" icon="building" invalid={!!err(errors.to)} onPress={() => setPicker('to')} />
            </Labeled>
            <Labeled label="Remarks">
              <IconInput icon="grid" value={form.remarks} onChangeText={t => setForm(p => ({ ...p, remarks: t }))} placeholder="Optional" maxLength={200} />
            </Labeled>
          </Card>

          <SectionTitle icon="box" title="Products & batches" />
          <View style={styles.modeRow}>
            <View style={styles.toggle}>
              {(['manual', 'scan'] as Mode[]).map(m => (
                <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }} style={[styles.toggleBtn, mode === m && styles.toggleOn]}>
                  <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{m === 'manual' ? 'Manual' : 'Scan'}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={mode === 'scan' ? scan : addLine} disabled={scanning} accessibilityRole="button" style={styles.addLine}>
              {scanning ? <ActivityIndicator size="small" color={colors.primary} /> : <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />}
              <Text style={styles.addLineText}>{mode === 'scan' ? 'Scan product' : 'Add product'}</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>{!form.fromId ? 'Choose the From store first. Only stock held there can be sent.' : mode === 'scan' ? 'Scan the product barcode / QR or its batch no. Each scan adds 1 unit.' : `Showing stock held at ${storeName(form.fromId)}.`}</Text>

          {form.lines.map((l, i) => {
            const avail = availableOf(l);
            const batches = batchesOf(l.productId);
            const p = lookups.products.find(x => x.value === l.productId);
            return (
              <View key={i} style={styles.line}>
                <View style={styles.lineTop}>
                  <View style={styles.flex}>
                    <SelectBox value={p?.label ?? ''} placeholder={form.fromId ? 'Select product' : 'Select From store first'} icon="box" disabled={!form.fromId} invalid={submitted && !!form.lines.length && !l.productId && filled === 0} onPress={() => setPicker({ product: i })} />
                  </View>
                  <Pressable onPress={() => removeLine(i)} accessibilityRole="button" accessibilityLabel="Remove product" style={styles.trash}>
                    <TrashIcon color={colors.error} size={16} />
                  </Pressable>
                </View>
                {l.productId ? (
                  <View style={styles.lineRow}>
                    <View style={styles.flex}>
                      <Text style={styles.metaLabel}>BATCH</Text>
                      {batches.length > 1 ? (
                        <Pressable onPress={() => setPicker({ batch: i })} accessibilityRole="button" style={styles.batchBtn}><Text style={styles.batchText} numberOfLines={1}>{l.batchNo} ▾</Text></Pressable>
                      ) : (
                        <Text style={styles.batchPlain} numberOfLines={1}>{l.batchNo}</Text>
                      )}
                    </View>
                    <View style={styles.avail}>
                      <Text style={styles.metaLabel}>AVAILABLE</Text>
                      <Text style={styles.availValue}>{avail}</Text>
                    </View>
                    <QtyStepper value={l.qty} min={0} max={avail} label="quantity" onChange={v => setLine(i, { qty: v })} />
                  </View>
                ) : null}
              </View>
            );
          })}
          {err(errors.lines) ? <Text style={styles.error}>{errors.lines}</Text> : null}

          <View style={styles.chipsRow}>
            <View style={styles.sumChip}><Text style={styles.sumLabel}>Lines</Text><Text style={styles.sumValue}>{filled}</Text></View>
            <View style={[styles.sumChip, styles.sumGreen]}><Text style={styles.sumLabel}>Units to dispatch</Text><Text style={[styles.sumValue, styles.sumValueGreen]}>{units}</Text></View>
          </View>
        </ScrollView>

        <View style={styles.note}>
          <Text style={styles.noteText}>{form.toId ? `${storeName(form.toId)} accepts or rejects each line; rejected units come back here.` : 'The receiving store accepts or rejects each line; rejected units come back here.'}</Text>
        </View>
        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}><Text style={styles.ghostText}>Cancel</Text></Pressable>
          <Pressable onPress={dispatch} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Dispatch</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <PickerSheet visible={!!sheet} title={sheet?.title ?? ''} options={sheet?.options ?? []} selected={sheet?.selected ?? ''} searchable={sheet?.search} searchPlaceholder="Search by product code or name" onSelect={v => sheet?.set(v)} onClose={() => setPicker(null)} />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: c.background },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retry: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    closeLink: { color: c.textSecondary, fontWeight: '700' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 17, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    route: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8, borderRadius: 18, backgroundColor: c.primarySoft },
    stop: { alignItems: 'center', gap: 6, width: 88 },
    stopIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center' },
    stopTo: { backgroundColor: c.primary },
    stopName: { fontSize: 12.5, fontWeight: '800', color: c.text },
    dash: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: c.primary },
    unitsPill: { position: 'absolute', alignSelf: 'center', left: '50%', marginLeft: -34, top: 8, paddingHorizontal: 10, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    unitsText: { fontSize: 11, fontWeight: '800', color: c.primary },
    modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    toggle: { flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: c.subtleBackground, borderWidth: 1, borderColor: c.border },
    toggleBtn: { paddingHorizontal: 16, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    toggleOn: { backgroundColor: c.primary },
    toggleText: { fontSize: 13, fontWeight: '800', color: c.textSecondary },
    toggleTextOn: { color: c.onPrimary },
    addLine: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft },
    addLineText: { fontSize: 13, fontWeight: '800', color: c.primary },
    hint: { fontSize: 12, color: c.textSecondary },
    line: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    lineTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    trash: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.errorBackground },
    lineRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    metaLabel: { fontSize: 10, fontWeight: '800', color: c.textSecondary, letterSpacing: 0.3 },
    batchBtn: { alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 10, height: 30, borderRadius: 10, justifyContent: 'center', backgroundColor: c.primarySoft },
    batchText: { fontSize: 12.5, fontWeight: '800', color: c.primary },
    batchPlain: { fontSize: 12.5, fontWeight: '800', color: c.text, marginTop: 4 },
    avail: { alignItems: 'center' },
    availValue: { fontSize: 16, fontWeight: '800', color: c.text, marginTop: 2 },
    error: { fontSize: 12, color: c.error },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sumChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: c.subtleBackground },
    sumGreen: { backgroundColor: '#DCFCE7' },
    sumLabel: { fontSize: 12, color: c.textSecondary, fontWeight: '700' },
    sumValueGreen: { color: '#15803D' },
    sumValue: { fontSize: 13, fontWeight: '800', color: c.text },
    note: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: c.surface },
    noteText: { fontSize: 12, color: c.textSecondary },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(StockTransferFormScreen);
