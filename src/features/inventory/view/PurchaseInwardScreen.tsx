import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BellIcon, BoxIcon, CheckIcon, CloseIcon } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { Card, Chips, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { dmyToIso, maskDmy } from '../../hr/model/employeeForm';
import { calcInward, InwardEntry, InwardForm, InwardHeader, InwardLine, InwardLookups } from '../model/purchaseFlow.types';
import { rs } from '../model/purchaseRequest.types';
import { PurchaseFlowService } from '../service/purchaseFlowService';
import { scanCode } from '../../qrscanner/service/qrScanner';
import QtyStepper from './components/QtyStepper';

type Mode = 'manual' | 'scan';

const blankEntry = (l: InwardLine): InwardEntry => ({ batchNo: l.batchNo, mfg: '', expiry: '', received: 0, damaged: 0, free: 0 });
const EMPTY_FORM: InwardForm = { storeId: '', billRef: '', billDate: '', freight: '', other: '', discount: '', roundOff: '', remarks: '', raiseNote: false, noteType: 'debit', noteReason: '', entries: [] };
const dec = (t: string) => t.replace(/[^0-9.-]/g, '');

/**
 * Receive goods against a purchase order: store, vendor bill, batch-wise quantities (manual or by scan), bill charges, credit / debit note.
 * Form comes from GET inventory/purchase/orders/{id}/inward-form; Save does POST inventory/purchase/orders/{id}/inward.
 */
const PurchaseInwardScreen = ({ navigation, route }: ScreenProps<'PurchaseInward'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { orderId, scanned } = route.params;

  const [header, setHeader] = useState<InwardHeader>({ poNo: orderId, vendor: '' });
  const [lookups, setLookups] = useState<InwardLookups>({ stores: [], noteTypes: [] });
  const [lines, setLines] = useState<InwardLine[]>([]);
  const [form, setForm] = useState<InwardForm>(EMPTY_FORM);
  const [mode, setMode] = useState<Mode>('manual');
  /** Lines picked for this receipt. The rest are shown greyed out. */
  const [active, setActive] = useState<number[]>([]);
  const [scanning, setScanning] = useState(false);
  const [storePicker, setStorePicker] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const set = useCallback(<K extends keyof InwardForm>(key: K, value: InwardForm[K]) => setForm(prev => ({ ...prev, [key]: value })), []);

  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setLoadError(null);
    PurchaseFlowService.inwardForm(orderId, c.signal)
      .then(d => {
        if (c.signal.aborted) {
          return;
        }
        setHeader(d.header);
        setLookups(d.lookups);
        setLines(d.lines);
        const entries = d.lines.map(blankEntry);
        // Codes scanned before: their products start selected, 1 received unit per scan
        const picked: number[] = [];
        let unknown = 0;
        (scanned ?? []).forEach(code => {
          const v = code.trim().toLowerCase();
          const at = d.lines.findIndex(l => l.code.toLowerCase() === v || l.batchNo.toLowerCase() === v);
          if (at < 0) {
            unknown += 1;
            return;
          }
          if (!picked.includes(at)) {
            picked.push(at);
          }
          entries[at] = { ...entries[at], received: Math.min(d.lines[at].pending, entries[at].received + 1) };
        });
        setActive(picked);
        if (scanned?.length) {
          setMode('scan');
        }
        if (unknown > 0) {
          AppAlert.show('Some codes skipped', `${unknown} scanned code(s) do not belong to ${d.header.poNo}.`);
        }
        setForm({ ...EMPTY_FORM, storeId: d.values.storeId, billRef: d.values.billRef, billDate: d.values.billDate, noteType: d.lookups.noteTypes[0]?.value ?? 'debit', entries });
      })
      .catch(e => !c.signal.aborted && setLoadError(e instanceof Error ? e.message : 'Could not load the form.'))
      .finally(() => !c.signal.aborted && setLoading(false));
    return () => c.abort();
  }, [orderId, scanned, attempt]);

  const setEntry = (i: number, patch: Partial<InwardEntry>) =>
    setForm(prev => ({ ...prev, entries: prev.entries.map((e, idx) => (idx === i ? { ...e, ...patch } : e)) }));

  const select = (i: number) => setActive(a => (a.includes(i) ? a : [...a, i]));
  const unselect = (i: number) => {
    setActive(a => a.filter(x => x !== i));
    setEntry(i, blankEntry(lines[i]));
  };

  const totals = useMemo(() => calcInward(lines, form), [lines, form]);
  const full = totals.received > 0 && totals.pendingAfter === 0;

  // Scan: a product code or batch number adds 1 received unit to its line (stops at the pending quantity)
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
    const v = out.result.value.toLowerCase();
    const i = lines.findIndex((l, idx) => l.code.toLowerCase() === v || form.entries[idx]?.batchNo.toLowerCase() === v || l.batchNo.toLowerCase() === v);
    if (i < 0) {
      AppAlert.show('Not in this order', `Code ${out.result.value} does not match a product of ${header.poNo}.`);
      return;
    }
    if (form.entries[i].received >= lines[i].pending) {
      AppAlert.show('Already complete', `${lines[i].name} is fully received.`);
      return;
    }
    select(i);
    setEntry(i, { received: form.entries[i].received + 1 });
  };

  const errors = useMemo(() => {
    const dateBad = (t: string) => !!t && !dmyToIso(t);
    const e = {
      store: form.storeId ? '' : 'Select where the stock goes',
      bill: form.billRef.trim() ? '' : 'Enter the vendor invoice number',
      billDate: dateBad(form.billDate) ? 'Use DD-MM-YYYY' : '',
      qty: totals.received < 1 ? 'Receive at least 1 unit' : '',
      note: form.raiseNote && !form.noteReason.trim() ? 'Give a reason for the note' : '',
      lines: form.entries.map((x, i) => {
        if (x.received > 0 && !x.batchNo.trim()) {
          return 'Batch no is needed';
        }
        if (dateBad(x.mfg) || dateBad(x.expiry)) {
          return 'Use DD-MM-YYYY for dates';
        }
        if (x.mfg && x.expiry && dmyToIso(x.expiry) <= dmyToIso(x.mfg)) {
          return 'Expiry must be after MFG';
        }
        return x.received > (lines[i]?.pending ?? 0) ? 'More than pending' : '';
      }),
    };
    return e;
  }, [form, totals.received, lines]);
  const valid = !errors.store && !errors.bill && !errors.billDate && !errors.qty && !errors.note && errors.lines.every(x => !x);
  const err = (m: string) => (submitted ? m : '');

  const save = async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await PurchaseFlowService.saveInward(orderId, lines, form);
      AppAlert.show(full ? 'Inward saved' : 'Partial inward saved', full ? 'All goods are received into stock.' : `${totals.pendingAfter} unit(s) are still pending.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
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

  const label = (list: { value: string; label: string }[], v: string) => list.find(o => o.value === v)?.label ?? '';

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}><BoxIcon color={colors.onPrimary} size={20} /></View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>Purchase Inward • {header.poNo}</Text>
          <Text style={styles.subtitle} numberOfLines={2}>{header.vendor} • receive batch-wise, partial or full quantity, with the vendor bill</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          <View style={[styles.status, full ? styles.statusFull : styles.statusPart]}>
            {full ? <CheckIcon color="#15803D" size={16} /> : <BoxIcon color="#B45309" size={16} />}
            <Text style={[styles.statusText, full ? styles.statusTextFull : styles.statusTextPart]}>{full ? 'Full receipt' : `Partial receipt · ${totals.pendingAfter} pending`}</Text>
          </View>

          <Card>
            <Labeled label="Receive into" required error={err(errors.store)}>
              <SelectBox value={label(lookups.stores, form.storeId)} placeholder="Select store" icon="building" invalid={!!err(errors.store)} onPress={() => setStorePicker(true)} />
            </Labeled>
            <Labeled label="Bill ref no (vendor invoice)" required error={err(errors.bill)}>
              <IconInput icon="receipt" value={form.billRef} onChangeText={t => set('billRef', t)} placeholder="e.g. DSP/7781" autoCapitalize="characters" invalid={!!err(errors.bill)} />
            </Labeled>
            <Labeled label="Bill date" error={err(errors.billDate)}>
              <IconInput icon="calendar" value={form.billDate} onChangeText={t => set('billDate', maskDmy(t))} placeholder="DD-MM-YYYY" keyboardType="number-pad" invalid={!!err(errors.billDate)} />
            </Labeled>
          </Card>

          <SectionTitle icon="box" title="Batch-wise receipt" />
          <View style={styles.modeRow}>
            <View style={styles.toggle}>
              {(['manual', 'scan'] as Mode[]).map(m => (
                <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }} style={[styles.toggleBtn, mode === m && styles.toggleOn]}>
                  <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{m === 'manual' ? 'Manual' : 'Scan'}</Text>
                </Pressable>
              ))}
            </View>
            {mode === 'scan' ? (
              <Pressable onPress={scan} disabled={scanning} accessibilityRole="button" style={styles.scanBtn}>
                {scanning ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.scanText}>Scan product</Text>}
              </Pressable>
            ) : null}
          </View>
          {mode === 'scan' ? <Text style={styles.hint}>Scan the product barcode / QR or its batch no. Each scan adds 1 received unit. {totals.received} received so far.</Text> : null}

          {lines.map((l, i) => {
            const e = form.entries[i];
            if (!e) {
              return null;
            }
            const done = l.pending === 0;
            const on = active.includes(i);
            const locked = done || !on;
            const pickable = mode === 'manual' && !on && !done;
            const lineErr = err(errors.lines[i]);
            return (
              <Pressable key={l.id} disabled={!pickable} onPress={() => select(i)} accessibilityRole={pickable ? 'button' : undefined} accessibilityLabel={pickable ? `Select ${l.name}` : undefined} style={[styles.line, on && styles.lineOn, locked && styles.lineDone]}>
                <View style={styles.lineTop}>
                  <View style={styles.flex}>
                    <Text style={styles.lineName} numberOfLines={1}>{l.name}</Text>
                    <Text style={styles.lineMeta}>{l.code} · Ordered {l.ordered} · received {l.received} · GST {l.gstRate}%</Text>
                  </View>
                  <View style={styles.pendingChip}><Text style={styles.pendingText}>{l.pending} pending</Text></View>
                </View>
                {on ? (
                  <View style={styles.selRow}>
                    <Text style={styles.selText}>Selected · edit the entry below</Text>
                    <Pressable onPress={() => unselect(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${l.name}`}><Text style={styles.selRemove}>Remove</Text></Pressable>
                  </View>
                ) : !done ? (
                  <Text style={styles.selHint}>{mode === 'manual' ? 'Tap to select this product' : 'Scan this product to select it'}</Text>
                ) : null}
                <Text style={styles.lineMeta}>Central stock in hand: {l.inHand}</Text>
                <View pointerEvents={locked ? 'none' : 'auto'} style={styles.fields}>
                <Labeled label="Batch no">
                  <IconInput icon="grid" value={e.batchNo} onChangeText={t => setEntry(i, { batchNo: t })} placeholder="Batch number" autoCapitalize="characters" locked={locked} />
                </Labeled>
                <View style={styles.pair}>
                  <View style={styles.flex}>
                    <Labeled label="MFG date">
                      <IconInput icon="calendar" value={e.mfg} onChangeText={t => setEntry(i, { mfg: maskDmy(t) })} placeholder="DD-MM-YYYY" keyboardType="number-pad" locked={locked} />
                    </Labeled>
                  </View>
                  <View style={styles.flex}>
                    <Labeled label="Expiry date">
                      <IconInput icon="calendar" value={e.expiry} onChangeText={t => setEntry(i, { expiry: maskDmy(t) })} placeholder="DD-MM-YYYY" keyboardType="number-pad" locked={locked} />
                    </Labeled>
                  </View>
                </View>
                <View style={styles.qtyRow}>
                  <View style={styles.qtyCell}>
                    <Text style={styles.qtyLabel}>Received</Text>
                    <QtyStepper value={e.received} max={l.pending} disabled={locked} label="received" onChange={v => setEntry(i, { received: v, damaged: Math.min(e.damaged, v) })} />
                  </View>
                  <View style={styles.qtyCell}>
                    <Text style={styles.qtyLabel}>Damaged</Text>
                    <QtyStepper value={e.damaged} max={e.received} disabled={locked || e.received === 0} color={colors.error} label="damaged" onChange={v => setEntry(i, { damaged: v })} />
                  </View>
                  <View style={styles.qtyCell}>
                    <Text style={styles.qtyLabel}>Free</Text>
                    <QtyStepper value={e.free} disabled={locked} label="free" onChange={v => setEntry(i, { free: v })} />
                  </View>
                </View>
                </View>
                {lineErr ? <Text style={styles.error}>{lineErr}</Text> : null}
              </Pressable>
            );
          })}
          {err(errors.qty) ? <Text style={styles.error}>{errors.qty}</Text> : null}

          <View style={styles.chipsRow}>
            <Summary label="Received" value={totals.received} />
            <Summary label="Damaged" value={totals.damaged} tone="red" />
            <Summary label="Free" value={totals.free} />
            <Summary label="Into stock" value={totals.intoStock} tone="green" />
            <Summary label="Pending after" value={totals.pendingAfter} tone="orange" />
          </View>

          <SectionTitle icon="receipt" title="Bill summary" />
          <Card>
            <View style={styles.pair}>
              <View style={styles.flex}><Labeled label="Freight ₹"><IconInput icon="box" value={form.freight} onChangeText={t => set('freight', dec(t))} placeholder="0.00" keyboardType="decimal-pad" /></Labeled></View>
              <View style={styles.flex}><Labeled label="Other charges ₹"><IconInput icon="grid" value={form.other} onChangeText={t => set('other', dec(t))} placeholder="0.00" keyboardType="decimal-pad" /></Labeled></View>
            </View>
            <View style={styles.pair}>
              <View style={styles.flex}><Labeled label="Cash discount ₹"><IconInput icon="check" value={form.discount} onChangeText={t => set('discount', dec(t))} placeholder="0.00" keyboardType="decimal-pad" /></Labeled></View>
              <View style={styles.flex}><Labeled label="Round off ₹ (±5)"><IconInput icon="refresh" value={form.roundOff} onChangeText={t => set('roundOff', dec(t))} placeholder="0.00" keyboardType="numbers-and-punctuation" /></Labeled></View>
            </View>
          </Card>
          <View style={styles.sum}>
            <Row label="Items total (incl. GST)" value={rs(totals.itemsTotal)} />
            <Row label="Charges − discount + round off" value={rs(totals.charges)} />
            <Row label="Net bill amount" value={rs(totals.net)} grand />
          </View>

          <Labeled label="Remarks">
            <IconInput icon="grid" value={form.remarks} onChangeText={t => set('remarks', t)} placeholder="Optional" multiline maxLength={300} />
          </Labeled>

          <Pressable onPress={() => set('raiseNote', !form.raiseNote)} accessibilityRole="checkbox" accessibilityState={{ checked: form.raiseNote }} style={[styles.noteCard, form.raiseNote && styles.noteCardOn]}>
            <View style={[styles.checkbox, form.raiseNote && styles.checkboxOn]}>{form.raiseNote ? <CheckIcon color={colors.onPrimary} size={14} /> : null}</View>
            <View style={styles.flex}>
              <Text style={styles.noteTitle}>Raise credit / debit note</Text>
              <Text style={styles.noteSub}>For damaged, short-supplied or rate-difference items. Suggested when damaged or pending qty is above 0.</Text>
            </View>
          </Pressable>
          {form.raiseNote ? (
            <Card>
              <Labeled label="Note type">
                <Chips options={lookups.noteTypes} selected={[form.noteType]} onChange={v => set('noteType', v[0])} />
              </Labeled>
              <Labeled label="Reason" required error={err(errors.note)}>
                <IconInput icon="grid" value={form.noteReason} onChangeText={t => set('noteReason', t)} placeholder="e.g. 2 bottles damaged in transit" invalid={!!err(errors.note)} maxLength={200} />
              </Labeled>
            </Card>
          ) : null}
        </ScrollView>

        <View style={styles.note}>
          <BellIcon color={colors.textSecondary} size={14} />
          <Text style={styles.noteText}>Branch head is alerted if any product drops below 10 units.</Text>
        </View>
        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}><Text style={styles.ghostText}>Cancel</Text></Pressable>
          <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{full ? 'Save inward' : 'Save partial inward'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <PickerSheet visible={storePicker} title="Receive into" options={lookups.stores} selected={form.storeId} onSelect={v => set('storeId', v)} onClose={() => setStorePicker(false)} />
    </SafeAreaView>
  );
};

const Summary = memo(({ label, value, tone }: { label: string; value: number; tone?: 'red' | 'green' | 'orange' }) => {
  const styles = useThemedStyles(makeStyles);
  const color = tone === 'red' ? '#DC2626' : tone === 'green' ? '#15803D' : tone === 'orange' ? '#B45309' : undefined;
  return (
    <View style={styles.sumChip}>
      <Text style={styles.sumLabel}>{label}</Text>
      <Text style={[styles.sumValue, color ? { color } : null]}>{value}</Text>
    </View>
  );
});

const Row = memo(({ label, value, grand }: { label: string; value: string; grand?: boolean }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sumRow}>
      <Text style={grand ? styles.grandLabel : styles.totalLabel}>{label}</Text>
      <Text style={grand ? styles.grandValue : styles.totalValue}>{value}</Text>
    </View>
  );
});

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
    title: { fontSize: 16.5, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 42, borderRadius: 12 },
    statusFull: { backgroundColor: '#DCFCE7' },
    statusPart: { backgroundColor: '#FEF3C7' },
    statusText: { fontSize: 13.5, fontWeight: '800' },
    statusTextFull: { color: '#15803D' },
    statusTextPart: { color: '#B45309' },
    modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    toggle: { flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: c.subtleBackground, borderWidth: 1, borderColor: c.border },
    toggleBtn: { paddingHorizontal: 16, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    toggleOn: { backgroundColor: c.primary },
    toggleText: { fontSize: 13, fontWeight: '800', color: c.textSecondary },
    toggleTextOn: { color: c.onPrimary },
    scanBtn: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    scanText: { fontSize: 13, fontWeight: '800', color: c.primary },
    hint: { fontSize: 12, color: c.textSecondary },
    line: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    lineOn: { borderColor: c.primary },
    lineDone: { opacity: 0.55 },
    fields: { gap: 10 },
    selRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    selText: { fontSize: 12, fontWeight: '800', color: c.primary },
    selRemove: { fontSize: 12, fontWeight: '800', color: c.error },
    selHint: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
    lineTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    lineName: { fontSize: 15.5, fontWeight: '800', color: c.text },
    lineMeta: { fontSize: 11.5, color: c.textSecondary },
    pendingChip: { paddingHorizontal: 10, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF3C7' },
    pendingText: { fontSize: 11.5, fontWeight: '800', color: '#B45309' },
    pair: { flexDirection: 'row', gap: 10 },
    qtyRow: { flexDirection: 'row', gap: 8 },
    qtyCell: { flex: 1, gap: 4, alignItems: 'flex-start' },
    qtyLabel: { fontSize: 11, fontWeight: '800', color: c.textSecondary, textTransform: 'uppercase' },
    error: { fontSize: 12, color: c.error },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sumChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: c.subtleBackground },
    sumLabel: { fontSize: 12, color: c.textSecondary, fontWeight: '700' },
    sumValue: { fontSize: 13, fontWeight: '800', color: c.text },
    sum: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.subtleBackground },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 13, color: c.textSecondary },
    totalValue: { fontSize: 13, fontWeight: '700', color: c.text },
    grandLabel: { fontSize: 14.5, fontWeight: '800', color: c.primary },
    grandValue: { fontSize: 17, fontWeight: '800', color: c.primary },
    noteCard: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.border },
    noteCardOn: { borderStyle: 'solid', borderColor: c.primary, backgroundColor: c.primarySoft },
    checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
    checkboxOn: { backgroundColor: c.primary, borderColor: c.primary },
    noteTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    noteSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    note: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: c.surface },
    noteText: { fontSize: 12, color: c.textSecondary, flex: 1 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(PurchaseInwardScreen);
