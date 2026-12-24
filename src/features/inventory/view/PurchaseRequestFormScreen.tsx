import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BellIcon, CloseIcon, ReceiptIcon } from '../../../shared/icons/Icons';
import { scanCode } from '../../qrscanner/service/qrScanner';
import { DatePickerSheet } from '../../../shared/ui/DatePickerSheet';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { Card, Chips, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { dmyToIso } from '../../hr/model/employeeForm';
import { PlusIcon, TrashIcon } from '../../leads/view/components/leadIcons';
import { calcRequest, EMPTY_REQUEST_FORM, EMPTY_REQUEST_LOOKUPS, Option, RequestForm, RequestLookups, rs } from '../model/purchaseRequest.types';
import { PurchaseRequestService } from '../service/purchaseRequestService';

type Mode = 'manual' | 'scan';
type Picker = 'branch' | { product: number };

const labelOf = (list: Option[], v: string) => list.find(o => o.value === v)?.label ?? '';

/**
 * New Purchase Request: branch, PO date, priority, products with quantity, notes.
 * Lists and prices come from GET inventory/purchase/requests/form; "Send request" does POST inventory/purchase/requests.
 */
const PurchaseRequestFormScreen = ({ navigation }: ScreenProps<'PurchaseRequestForm'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [form, setForm] = useState<RequestForm>(EMPTY_REQUEST_FORM);
  const [lookups, setLookups] = useState<RequestLookups>(EMPTY_REQUEST_LOOKUPS);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<Mode>('manual');
  const [dateOpen, setDateOpen] = useState(false);
  const [scanning, setScanning] = useState(false);

  const set = useCallback(<K extends keyof RequestForm>(key: K, value: RequestForm[K]) => setForm(prev => ({ ...prev, [key]: value })), []);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setLoadError(null);
    PurchaseRequestService.form(c.signal)
      .then(d => {
        if (!c.signal.aborted) {
          setLookups(d.lookups);
          setForm(d.values);
        }
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setLoadError(e instanceof Error ? e.message : 'Could not load the form.');
        }
      })
      .finally(() => {
        if (!c.signal.aborted) {
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [attempt]);

  const totals = useMemo(() => calcRequest(form.items, lookups.products), [form.items, lookups.products]);

  const setItem = (i: number, patch: Partial<RequestForm['items'][number]>) =>
    setForm(prev => ({ ...prev, items: prev.items.map((x, idx) => (idx === i ? { ...x, ...patch } : x)) }));
  const addItem = () => setForm(prev => ({ ...prev, items: [...prev.items, { productId: '', qty: 1 }] }));
  const removeItem = (i: number) => setForm(prev => ({ ...prev, items: prev.items.length > 1 ? prev.items.filter((_, idx) => idx !== i) : [{ productId: '', qty: 1 }] }));

  // Scan: match the code to a product, then add it (or raise its quantity if it is already in the list)
  const scan = async () => {
    if (scanning) {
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
    const code = out.result.value.toLowerCase();
    const p = lookups.products.find(x => x.code.toLowerCase() === code || x.value.toLowerCase() === code);
    if (!p) {
      AppAlert.show('Product not found', 'No product matches code ' + out.result.value + '.');
      return;
    }
    setForm(prev => {
      const at = prev.items.findIndex(x => x.productId === p.value);
      if (at >= 0) {
        return { ...prev, items: prev.items.map((x, i) => (i === at ? { ...x, qty: x.qty + 1 } : x)) };
      }
      const blank = prev.items.findIndex(x => !x.productId);
      return blank >= 0 ? { ...prev, items: prev.items.map((x, i) => (i === blank ? { ...x, productId: p.value } : x)) } : { ...prev, items: [...prev.items, { productId: p.value, qty: 1 }] };
    });
  };

  const errors = useMemo(() => {
    const ids = form.items.map(i => i.productId).filter(Boolean);
    return {
      branch: form.branchId ? '' : 'Select the branch',
      date: dmyToIso(form.poDate) ? '' : 'Use DD-MM-YYYY',
      priority: form.priority ? '' : 'Select the priority',
      items: ids.length === 0 ? 'Add at least one product' : form.items.some(i => !i.productId) ? 'Choose a product for every row' : form.items.some(i => i.qty < 1) ? 'Quantity must be 1 or more' : '',
    };
  }, [form]);
  const valid = Object.values(errors).every(e => !e);
  const err = (e: string) => (submitted ? e : '');

  const send = async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await PurchaseRequestService.send(form);
      AppAlert.show('Request sent', 'The head office has been notified.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not send', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (loadError) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>{loadError}</Text>
        <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.closeLink}>Close</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const taken = (i: number) => new Set(form.items.map((x, idx) => (idx === i ? '' : x.productId)).filter(Boolean));
  const sheet =
    picker === 'branch'
      ? { title: 'Requesting branch', options: lookups.branches, selected: form.branchId, set: (v: string) => set('branchId', v) }
      : picker
        ? {
            title: 'Product',
            // A product already added is not offered again
            options: lookups.products.filter(p => !taken(picker.product).has(p.value)).map(p => ({ value: p.value, label: p.label })),
            selected: form.items[picker.product]?.productId ?? '',
            set: (v: string) => setItem(picker.product, { productId: v }),
          }
        : null;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <ReceiptIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>New Purchase Request</Text>
          <Text style={styles.subtitle} numberOfLines={2}>Request products. The head office is notified to compare vendor quotes and approve it.</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          <View style={styles.preview}>
            <Text style={styles.previewTag}>ESTIMATED TOTAL</Text>
            <Text style={styles.previewTotal}>{rs(totals.total)}</Text>
            <Text style={styles.previewSub}>{form.items.filter(i => i.productId).length} products · GST {rs(totals.gst)}</Text>
          </View>

          <SectionTitle icon="building" title="Request details" />
          <Card>
            <Labeled label="Requesting branch" required error={err(errors.branch)}>
              <SelectBox value={labelOf(lookups.branches, form.branchId)} placeholder="Select branch" icon="map" invalid={!!err(errors.branch)} onPress={() => setPicker('branch')} />
            </Labeled>
            <Labeled label="PO date" required error={err(errors.date)}>
              <SelectBox value={form.poDate} placeholder="Select date" icon="calendar" invalid={!!err(errors.date)} onPress={() => setDateOpen(true)} />
            </Labeled>
            <Labeled label="Priority" required error={err(errors.priority)}>
              <Chips options={lookups.priorities} selected={form.priority ? [form.priority] : []} onChange={v => set('priority', v[0])} />
            </Labeled>
          </Card>

          <SectionTitle icon="box" title="Products" />
          <View style={styles.modeRow}>
            <View style={styles.toggle}>
              {(['manual', 'scan'] as Mode[]).map(m => (
                <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }} style={[styles.toggleBtn, mode === m && styles.toggleOn]}>
                  <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{m === 'manual' ? 'Manual' : 'Scan'}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={mode === 'scan' ? scan : addItem} disabled={scanning} accessibilityRole="button" style={styles.addLine}>
              {scanning ? <ActivityIndicator size="small" color={colors.primary} /> : <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />}
              <Text style={styles.addLineText}>{mode === 'scan' ? 'Scan product' : 'Add product'}</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>{mode === 'scan' ? 'Scan the barcode / QR code on the product. Scanning it again adds 1 to its quantity.' : 'Pick from all products. A product already added is greyed out.'}</Text>
          {form.items.map((it, i) => {
            const line = totals.lines[i];
            const p = line.product;
            return (
              <View key={i} style={styles.line}>
                <View style={styles.lineTop}>
                  <View style={styles.flex}>
                    <SelectBox value={p?.label ?? ''} placeholder="Select product" icon="box" invalid={submitted && !it.productId} onPress={() => setPicker({ product: i })} />
                  </View>
                  <Pressable onPress={() => removeItem(i)} accessibilityRole="button" accessibilityLabel="Remove product" style={styles.trash}>
                    <TrashIcon color={colors.error} size={16} />
                  </Pressable>
                </View>
                <View style={styles.lineRow}>
                  <View style={styles.stepper}>
                    <Pressable onPress={() => setItem(i, { qty: Math.max(1, it.qty - 1) })} accessibilityRole="button" accessibilityLabel="Decrease quantity" style={styles.stepBtn}>
                      <Text style={styles.stepText}>−</Text>
                    </Pressable>
                    <Text style={styles.qty}>{it.qty}</Text>
                    <Pressable onPress={() => setItem(i, { qty: it.qty + 1 })} accessibilityRole="button" accessibilityLabel="Increase quantity" style={styles.stepBtn}>
                      <Text style={styles.stepText}>+</Text>
                    </Pressable>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.meta}>HSN {p?.hsn || '-'} · GST {p?.gstRate ?? 0}%</Text>
                    <Text style={styles.meta}>Unit {rs(p?.unitPrice ?? 0)}</Text>
                  </View>
                  <Text style={styles.amount}>{rs(line.amount)}</Text>
                </View>
              </View>
            );
          })}
          {err(errors.items) ? <Text style={styles.error}>{errors.items}</Text> : null}

          <View style={styles.totals}>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Sub total</Text><Text style={styles.totalValue}>{rs(totals.subTotal)}</Text></View>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>GST</Text><Text style={styles.totalValue}>{rs(totals.gst)}</Text></View>
            <View style={[styles.totalRow, styles.grand]}><Text style={styles.grandLabel}>Estimated total</Text><Text style={styles.grandValue}>{rs(totals.total)}</Text></View>
          </View>

          <Labeled label="Notes">
            <IconInput icon="grid" value={form.notes} onChangeText={t => set('notes', t)} placeholder="Why is this stock needed?" multiline maxLength={300} />
          </Labeled>
        </ScrollView>

        <View style={styles.note}>
          <BellIcon color={colors.textSecondary} size={14} />
          <Text style={styles.noteText}>The head office gets a notification alert.</Text>
        </View>
        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={send} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Send request</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <DatePickerSheet visible={dateOpen} title="PO date" value={form.poDate} minDate={new Date()} onSelect={v => set('poDate', v)} onClose={() => setDateOpen(false)} />
      <PickerSheet searchable={picker !== 'branch'} searchPlaceholder="Search by product code or name" visible={!!sheet} title={sheet?.title ?? ''} options={sheet?.options ?? []} selected={sheet?.selected ?? ''} onSelect={v => sheet?.set(v)} onClose={() => setPicker(null)} />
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
    preview: { padding: 16, borderRadius: 18, backgroundColor: c.primary, gap: 2 },
    previewTag: { fontSize: 11, fontWeight: '800', color: c.onPrimary, opacity: 0.8, letterSpacing: 0.6 },
    previewTotal: { fontSize: 28, fontWeight: '800', color: c.onPrimary },
    previewSub: { fontSize: 12, color: c.onPrimary, opacity: 0.85 },
    line: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    lineTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    trash: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.errorBackground },
    lineRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    stepBtn: { width: 36, height: 38, alignItems: 'center', justifyContent: 'center' },
    stepText: { fontSize: 18, fontWeight: '800', color: c.primary },
    qty: { minWidth: 32, textAlign: 'center', fontSize: 15, fontWeight: '800', color: c.text },
    meta: { fontSize: 11.5, color: c.textSecondary, fontWeight: '600' },
    amount: { fontSize: 15, fontWeight: '800', color: c.text },
    error: { fontSize: 12, color: c.error },
    modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    toggle: { flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: c.subtleBackground, borderWidth: 1, borderColor: c.border },
    toggleBtn: { paddingHorizontal: 16, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    toggleOn: { backgroundColor: c.primary },
    toggleText: { fontSize: 13, fontWeight: '800', color: c.textSecondary },
    toggleTextOn: { color: c.onPrimary },
    hint: { fontSize: 12, color: c.textSecondary },
    addLine: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft },
    addLineText: { fontSize: 13, fontWeight: '800', color: c.primary },
    totals: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.subtleBackground },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
    totalLabel: { fontSize: 13, color: c.textSecondary },
    totalValue: { fontSize: 13, fontWeight: '700', color: c.text },
    grand: { marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: c.border },
    grandLabel: { fontSize: 14.5, fontWeight: '800', color: c.primary },
    grandValue: { fontSize: 16, fontWeight: '800', color: c.primary },
    note: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: c.surface },
    noteText: { fontSize: 12, color: c.textSecondary },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(PurchaseRequestFormScreen);
