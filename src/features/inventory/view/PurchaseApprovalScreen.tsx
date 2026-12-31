import React, { memo, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BoxIcon, CheckIcon, CloseIcon, ReceiptIcon } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { getTint, Tint } from '../../../shared/ui/tint';
import { pickFile } from '../../consultation/service/filePicker';
import { IconInput, Labeled } from '../../consultation/view/components/ui';
import { PurchaseTone } from '../model/purchase.types';
import { ApprovalChoice, ApprovalData, calcApproval, leastQuote } from '../model/purchaseFlow.types';
import { rs } from '../model/purchaseRequest.types';
import { PurchaseFlowService } from '../service/purchaseFlowService';

const TINT: Record<PurchaseTone, Tint> = { green: 'green', orange: 'orange', red: 'pink', blue: 'blue', purple: 'purple', gray: 'primary' };

/**
 * Approve a purchase request: pick the vendor for every product (least quote first), see the price effect,
 * add the vendor's proforma, then "Approve & raise PO" (one PO per vendor) or "Reject" with a remark.
 * Data: GET inventory/purchase/requests/{id}/approval. Approve: POST .../approve. Reject: POST .../reject.
 */
const PurchaseApprovalScreen = ({ navigation, route }: ScreenProps<'PurchaseApproval'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { id } = route.params;

  const [data, setData] = useState<ApprovalData | null>(null);
  const [choice, setChoice] = useState<Record<string, ApprovalChoice>>({});
  const [remarks, setRemarks] = useState('');
  const [picker, setPicker] = useState<string | null>(null);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const c = new AbortController();
    setError(null);
    setData(null);
    PurchaseFlowService.approvalForm(id, c.signal)
      .then(d => {
        if (c.signal.aborted) {
          return;
        }
        setData(d);
        // every product starts on its least quote
        setChoice(Object.fromEntries(d.items.map(it => [it.id, { vendorId: leastQuote(it)?.vendorId ?? '', proformaName: '', proformaUrl: '' }])));
      })
      .catch(e => !c.signal.aborted && setError(e instanceof Error ? e.message : 'Could not load this request.'));
    return () => c.abort();
  }, [id, attempt]);

  const items = useMemo(() => data?.items ?? [], [data]);
  const totals = useMemo(() => calcApproval(items, choice), [items, choice]);
  const decidable = data?.status.label === 'Pending';

  const useLeast = () => setChoice(prev => Object.fromEntries(items.map(it => [it.id, { ...prev[it.id], vendorId: leastQuote(it)?.vendorId ?? prev[it.id]?.vendorId ?? '' }])));

  const attach = async (itemId: string) => {
    const f = await pickFile('history_document');
    if (!f) {
      return;
    }
    try {
      const url = await PurchaseFlowService.uploadProforma(id, itemId, f);
      setChoice(prev => ({ ...prev, [itemId]: { ...prev[itemId], proformaName: f.name, proformaUrl: url } }));
    } catch (e) {
      AppAlert.show('Could not upload', e instanceof Error ? e.message : 'Try again.');
    }
  };

  const approve = async () => {
    if (busy) {
      return;
    }
    if (items.some(it => !choice[it.id]?.vendorId)) {
      AppAlert.show('Choose vendors', 'Pick a vendor for every product.');
      return;
    }
    setBusy('approve');
    try {
      await PurchaseFlowService.approve(
        id,
        items.map((it, i) => ({ itemId: it.id, vendorId: choice[it.id].vendorId, unitPrice: totals.lines[i].price, proformaUrl: choice[it.id].proformaUrl || null })),
        remarks,
      );
      AppAlert.show('Approved', `${totals.orders} purchase order${totals.orders === 1 ? '' : 's'} raised.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not approve', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(null);
    }
  };

  const reject = () => {
    if (busy) {
      return;
    }
    if (!remarks.trim()) {
      AppAlert.show('Remarks needed', 'Write a note for the requester to reject this request.');
      return;
    }
    AppAlert.show('Reject this request?', 'The requester is told it was rejected.', [
      { text: 'Back', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          setBusy('reject');
          try {
            await PurchaseFlowService.act('requests', id, 'reject', remarks);
            navigation.goBack();
          } catch (e) {
            AppAlert.show('Could not reject', e instanceof Error ? e.message : 'Try again.');
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  };

  const pillTint = data ? getTint(colors, TINT[data.status.tone]) : null;
  const sheetItem = items.find(it => it.id === picker);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}><ReceiptIcon color={colors.onPrimary} size={20} /></View>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>{data?.no ?? id}</Text>
            {data && pillTint ? <View style={[styles.pill, { backgroundColor: pillTint.bg }]}><Text style={[styles.pillText, { color: pillTint.fg }]}>{data.status.label}</Text></View> : null}
          </View>
          <Text style={styles.subtitle} numberOfLines={2}>{data?.subtitle ?? 'Loading...'}</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      {!data ? (
        <View style={styles.center}>
          {error ? (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retry}><Text style={styles.retryText}>Retry</Text></Pressable>
            </>
          ) : (
            <ActivityIndicator color={colors.link} />
          )}
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.info}>
              {data.info.map(t => (
                <View key={t.label} style={styles.infoCell}>
                  <Text style={styles.infoLabel}>{t.label}</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>{t.value}</Text>
                </View>
              ))}
            </View>

            <View style={styles.sectionRow}>
              <BoxIcon color={colors.link} size={16} />
              <Text style={styles.section}>Requested products</Text>
              {decidable ? (
                <Pressable onPress={useLeast} accessibilityRole="button" style={styles.leastBtn}>
                  <Text style={styles.leastBtnText}>★ Use least prices</Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.hint}>Choose a vendor for each product, least price first. Products from different vendors are split into one purchase order per vendor.</Text>

            {items.map((it, i) => {
              const line = totals.lines[i];
              const ch = choice[it.id];
              const least = leastQuote(it);
              const isLeast = !!line.quote && !!least && line.quote.price <= least.price;
              const delta = it.requestPrice > 0 ? ((line.price - it.requestPrice) / it.requestPrice) * 100 : 0;
              const deltaUp = delta > 0.05;
              const deltaDown = delta < -0.05;
              return (
                <View key={it.id} style={styles.item}>
                  <View style={styles.itemHead}>
                    <View style={styles.no}><Text style={styles.noText}>{i + 1}</Text></View>
                    <View style={styles.flex}>
                      <Text style={styles.itemName} numberOfLines={2}>{it.name}</Text>
                      <Text style={styles.itemMeta}>{it.code} · HSN {it.hsn || '-'}</Text>
                    </View>
                    <Text style={styles.amount}>{rs(line.amount)}</Text>
                  </View>

                  <View style={styles.stockRow}>
                    <View style={styles.stock}><Text style={styles.stockLabel}>Central store</Text><Text style={[styles.stockValue, it.central === 0 && styles.stockZero]}>{it.central}</Text></View>
                    <View style={styles.stock}><Text style={styles.stockLabel}>Branch store</Text><Text style={[styles.stockValue, it.branch === 0 && styles.stockZero]}>{it.branch}</Text></View>
                    <View style={styles.stock}><Text style={styles.stockLabel}>Request qty</Text><Text style={styles.stockValue}>{it.qty}</Text></View>
                    <View style={styles.stock}><Text style={styles.stockLabel}>GST</Text><Text style={styles.stockValue}>{it.gstRate}%</Text></View>
                  </View>

                  <Text style={styles.fieldLabel}>Vendor <Text style={styles.fieldSub}>(least price first)</Text></Text>
                  <Pressable onPress={() => decidable && setPicker(it.id)} disabled={!decidable} accessibilityRole="button" style={[styles.vendor, !decidable && styles.vendorOff]}>
                    <Text style={styles.vendorText} numberOfLines={1}>{line.quote ? `${line.quote.vendor} · ${rs(line.quote.price)}${isLeast ? ' ★' : ''}` : 'Choose vendor'}</Text>
                    <Text style={styles.chev}>▾</Text>
                  </Pressable>

                  <View style={styles.chipsRow}>
                    {isLeast ? <View style={styles.leastChip}><Text style={styles.leastChipText}>🏆 Least price</Text></View> : null}
                    {ch?.proformaName ? (
                      <View style={styles.fileChip}>
                        <Text style={styles.fileText} numberOfLines={1}>{ch.proformaName}</Text>
                        {decidable ? <Pressable onPress={() => setChoice(p => ({ ...p, [it.id]: { ...p[it.id], proformaName: '', proformaUrl: '' } }))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Remove proforma"><Text style={styles.fileX}>✕</Text></Pressable> : null}
                      </View>
                    ) : decidable ? (
                      <Pressable onPress={() => attach(it.id)} accessibilityRole="button" style={styles.proforma}><Text style={styles.proformaText}>📎 Add proforma</Text></Pressable>
                    ) : null}
                  </View>

                  <View style={styles.priceRow}>
                    <View>
                      <Text style={styles.stockLabel}>Unit price</Text>
                      <Text style={styles.price}>{rs(line.price)}</Text>
                    </View>
                    <View style={[styles.delta, deltaUp && styles.deltaUp, deltaDown && styles.deltaDown]}>
                      <Text style={[styles.deltaText, deltaUp && styles.deltaTextUp, deltaDown && styles.deltaTextDown]}>{deltaUp ? '+' : ''}{delta.toFixed(1)}%</Text>
                    </View>
                    <View style={styles.priceNotes}>
                      <Text style={styles.note}>Request {rs(it.requestPrice)}</Text>
                      {it.lastQuote != null ? <Text style={styles.note}>Last quote {rs(it.lastQuote)}</Text> : null}
                    </View>
                  </View>
                </View>
              );
            })}

            <View style={styles.totals}>
              <View style={styles.totalRow}><Text style={styles.totalLabel}>Sub total</Text><Text style={styles.totalValue}>{rs(totals.sub)}</Text></View>
              <View style={styles.totalRow}><Text style={styles.totalLabel}>GST</Text><Text style={styles.totalValue}>{rs(totals.gst)}</Text></View>
              <View style={styles.grand}><Text style={styles.grandLabel}>Order total</Text><Text style={styles.grandValue}>{rs(totals.total)}</Text></View>
              <Text style={styles.poNote}>{totals.orders} purchase order{totals.orders === 1 ? '' : 's'} will be raised</Text>
            </View>

            {decidable ? (
              <Labeled label="Remarks" hint="Required to reject. Shown to the requester.">
                <IconInput icon="grid" value={remarks} onChangeText={setRemarks} placeholder="Add a note for the requester" multiline maxLength={300} />
              </Labeled>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}><Text style={styles.ghostText}>Close</Text></Pressable>
            {decidable ? (
              <>
                <Pressable onPress={reject} disabled={!!busy} accessibilityRole="button" style={styles.reject}>
                  {busy === 'reject' ? <ActivityIndicator color={colors.error} /> : <Text style={styles.rejectText}>Reject</Text>}
                </Pressable>
                <Pressable onPress={approve} disabled={!!busy} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || busy === 'approve') && styles.pressed]}>
                  {busy === 'approve' ? <ActivityIndicator color={colors.onPrimary} /> : (
                    <View style={styles.primaryRow}><CheckIcon color={colors.onPrimary} size={16} /><Text style={styles.primaryText}>Approve & raise PO</Text></View>
                  )}
                </Pressable>
              </>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      )}

      <PickerSheet
        visible={!!sheetItem}
        title="Choose vendor (least price first)"
        options={(sheetItem?.quotes ?? []).map((q, n) => ({ value: q.vendorId, label: `${q.vendor} · ${rs(q.price)}${n === 0 ? ' ★ Least' : ''}` }))}
        selected={picker ? choice[picker]?.vendorId ?? '' : ''}
        onSelect={v => picker && setChoice(p => ({ ...p, [picker]: { ...p[picker], vendorId: v } }))}
        onClose={() => setPicker(null)}
      />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retry: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 17, fontWeight: '800', color: c.text, flexShrink: 1 },
    pill: { paddingHorizontal: 10, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    pillText: { fontSize: 11.5, fontWeight: '800' },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    info: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, padding: 14, borderRadius: 16, backgroundColor: c.subtleBackground },
    infoCell: { width: '50%', paddingRight: 8 },
    infoLabel: { fontSize: 11, color: c.textSecondary },
    infoValue: { fontSize: 14.5, fontWeight: '800', color: c.text, marginTop: 1 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    section: { flex: 1, fontSize: 15, fontWeight: '800', color: c.link },
    leastBtn: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft },
    leastBtnText: { fontSize: 12.5, fontWeight: '800', color: c.link },
    hint: { fontSize: 12, color: c.textSecondary, lineHeight: 17 },
    item: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    no: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    noText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    itemName: { fontSize: 15, fontWeight: '800', color: c.text },
    itemMeta: { fontSize: 11.5, color: c.textSecondary, marginTop: 2 },
    amount: { fontSize: 16, fontWeight: '800', color: c.link },
    stockRow: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: c.subtleBackground },
    stock: { flex: 1, gap: 2 },
    stockLabel: { fontSize: 10, fontWeight: '800', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.2 },
    stockValue: { fontSize: 14, fontWeight: '800', color: c.text },
    stockZero: { color: c.error },
    fieldLabel: { fontSize: 12.5, fontWeight: '800', color: c.text },
    fieldSub: { fontWeight: '600', color: c.textSecondary },
    vendor: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    vendorOff: { opacity: 0.6 },
    vendorText: { flex: 1, fontSize: 14, fontWeight: '700', color: c.text },
    chev: { fontSize: 14, color: c.textSecondary },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    leastChip: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: c.successSoft },
    leastChipText: { fontSize: 12, fontWeight: '800', color: c.successText },
    proforma: { paddingHorizontal: 12, height: 28, borderRadius: 14, justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft },
    proformaText: { fontSize: 12, fontWeight: '800', color: c.link },
    fileChip: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '70%', paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: c.primarySoft },
    fileText: { flexShrink: 1, fontSize: 12, fontWeight: '700', color: c.link },
    fileX: { fontSize: 12, fontWeight: '800', color: c.error },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    price: { fontSize: 18, fontWeight: '800', color: c.text },
    delta: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: c.subtleBackground },
    deltaUp: { backgroundColor: c.errorBackground },
    deltaDown: { backgroundColor: c.successSoft },
    deltaText: { fontSize: 12, fontWeight: '800', color: c.textSecondary },
    deltaTextUp: { color: c.error },
    deltaTextDown: { color: c.successText },
    priceNotes: { flex: 1, alignItems: 'flex-end', gap: 2 },
    note: { fontSize: 11.5, color: c.textSecondary },
    totals: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.subtleBackground },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
    totalLabel: { fontSize: 13, color: c.textSecondary },
    totalValue: { fontSize: 13, fontWeight: '700', color: c.text },
    grand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingHorizontal: 14, height: 46, borderRadius: 12, backgroundColor: c.primary },
    grandLabel: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
    grandValue: { fontSize: 18, fontWeight: '800', color: c.onPrimary },
    poNote: { fontSize: 12, color: c.textSecondary, textAlign: 'center', marginTop: 2 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    reject: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.errorBackground, borderWidth: 1, borderColor: c.error },
    rejectText: { fontSize: 13.5, fontWeight: '800', color: c.error },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    primaryText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(PurchaseApprovalScreen);
