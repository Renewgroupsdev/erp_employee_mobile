import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { GridIcon } from '../../../../shared/icons/Icons';
import { ConsultationLookups, Decision, DiscountType, PaymentData, rupees } from '../../model/consultation.types';
import { ChoiceCard, IconInput, Labeled, SectionTitle, ToggleRow } from '../components/ui';

interface Props {
  payment: PaymentData;
  lookups: ConsultationLookups;
  phone: string;
  onChange: (p: PaymentData) => void;
  errors: Record<string, string>;
  sending: boolean;
  onSendDiscount: () => void;
}

const num = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** What the customer would pay after the requested discount (preview only: the manager decides) */
export const discountPreview = (total: number, type: DiscountType, value: string) => {
  const v = num(value);
  const off = type === 'percentage' ? (total * Math.min(v, 100)) / 100 : Math.min(v, total);
  return Math.round(off * 100) / 100;
};

/** Money that is really due: the total less the discount the branch manager approved */
export const payableOf = (p: PaymentData) => Math.max(0, p.total - (p.discount.status === 'approved' ? p.discount.approvedAmount : 0));

/** Step 4: price table, the customer's decision, discount request, payment mode and the money summary */
const PaymentStep = ({ payment, lookups, phone, onChange, errors, sending, onSendDiscount }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const set = (p: Partial<PaymentData>) => onChange({ ...payment, ...p });
  const setDiscount = (p: Partial<PaymentData['discount']>) => set({ discount: { ...payment.discount, ...p } });

  const goAhead = payment.decision === 'go_ahead';
  const payable = payableOf(payment);
  const mode = lookups.paymentModes.find(m => m.value === payment.mode);
  const d = payment.discount;
  const off = discountPreview(payment.total, d.type, d.value);
  const advance = num(payment.advance);
  const decide = (decision: Decision) => set({ decision });

  const modeChips = lookups.paymentModes.length === 0 ? (
    <Text style={styles.note}>No payment modes were sent by the server.</Text>
  ) : (
    <View style={styles.modes}>
      {lookups.paymentModes.map(m => {
        const on = m.value === payment.mode;
        const Icon = ICON_REGISTRY[m.icon] ?? GridIcon;
        return (
          <Pressable key={m.value} onPress={() => set({ mode: m.value, modeFields: {} })} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.mode, on && styles.modeOn]}>
            <Icon color={on ? colors.primarySoftText : colors.textSecondary} size={16} />
            <Text style={[styles.modeText, on && styles.modeTextOn]}>{m.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  const modeFields = mode?.fields.map(f => (
    <View key={f.key} style={styles.flex}>
      <Labeled label={f.label} required={f.required} error={errors[`mode_${f.key}`]}>
        <IconInput
          icon="receipt"
          value={payment.modeFields[f.key] ?? ''}
          onChangeText={t => set({ modeFields: { ...payment.modeFields, [f.key]: t } })}
          placeholder={f.placeholder}
          invalid={!!errors[`mode_${f.key}`]}
        />
      </Labeled>
    </View>
  ));

  return (
    <View style={styles.wrap}>
      <SectionTitle icon="receipt" title="Price Details" />
      <View style={styles.table}>
        <View style={[styles.tr, styles.thead]}>
          <Text style={[styles.th, styles.cName]}>Treatment</Text>
          <Text style={[styles.th, styles.cNum]}>Price / sitting</Text>
          <Text style={[styles.th, styles.cSmall]}>Sittings</Text>
          <Text style={[styles.th, styles.cNum]}>Amount</Text>
        </View>
        {payment.priceLines.length === 0 ? (
          <View style={[styles.tr, styles.trLine]}>
            <Text style={[styles.td, styles.cName]}>No treatment added yet. Go back to the Treatment step and save it.</Text>
          </View>
        ) : null}
        {payment.priceLines.map((l, i) => (
          <View key={i} style={[styles.tr, styles.trLine]}>
            <Text style={[styles.td, styles.cName, styles.bold]} numberOfLines={2}>{l.treatment}</Text>
            <Text style={[styles.td, styles.cNum]}>{rupees(l.pricePerSitting)}</Text>
            <Text style={[styles.td, styles.cSmall]}>{l.sittings}</Text>
            <Text style={[styles.td, styles.cNum, styles.bold]}>{rupees(l.amount)}</Text>
          </View>
        ))}
        <View style={[styles.tr, styles.totalRow]}>
          <Text style={[styles.th, styles.totalLabel]}>Total treatment price</Text>
          <Text style={[styles.th, styles.totalValue]}>{rupees(payment.total)}</Text>
        </View>
      </View>

      <SectionTitle icon="check" title="Customer's decision" />
      <View style={styles.choices}>
        <ChoiceCard icon="box" title="Go ahead with treatment" sub={`Collect the treatment payment · ${rupees(payment.total)}`} on={goAhead} onPress={() => decide('go_ahead')} />
        <ChoiceCard icon="user" title="Consultation fee only" sub="Treatment not taken now · moves to Nill Card" on={!goAhead} onPress={() => decide('consult_only')} />
      </View>

      {goAhead ? (
        <>
          {/* Discount: needs the branch manager's approval */}
          <View style={d.enabled ? styles.panel : undefined}>
            <ToggleRow value={d.enabled} onChange={v => setDiscount({ enabled: v })} title="% Discount" right="Needs the branch manager's approval" />
            {d.enabled ? (
              <View style={styles.panelBody}>
                <View style={styles.seg}>
                  {(['percentage', 'amount'] as DiscountType[]).map(t => (
                    <Pressable key={t} onPress={() => setDiscount({ type: t })} accessibilityRole="button" style={[styles.segItem, d.type === t && styles.segOn]}>
                      <Text style={[styles.segText, d.type === t && styles.segTextOn]}>{t === 'percentage' ? '% Percentage' : '₹ Amount'}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.two}>
                  <View style={styles.flex}>
                    <Labeled label={d.type === 'percentage' ? 'Discount %' : 'Discount ₹'} error={errors.discountValue}>
                      <IconInput value={d.value} onChangeText={t => setDiscount({ value: t.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" placeholder="0" invalid={!!errors.discountValue} />
                    </Labeled>
                  </View>
                  <View style={styles.flex}>
                    <Labeled label="Customer would pay">
                      <View style={styles.pay}>
                        <Text style={styles.payOff}>{rupees(off)} off</Text>
                        <Text style={styles.payValue}>{rupees(Math.max(0, payment.total - off))}</Text>
                      </View>
                    </Labeled>
                  </View>
                </View>
                <Labeled label="Reason (the branch manager reads this)" required error={errors.discountReason}>
                  <IconInput value={d.reason} onChangeText={t => setDiscount({ reason: t })} placeholder="Why does this customer need a discount?" multiline invalid={!!errors.discountReason} />
                </Labeled>

                {d.status === 'pending' ? <Text style={[styles.banner, styles.bannerWait]}>Sent. Waiting for the branch manager's decision.</Text> : null}
                {d.status === 'approved' ? <Text style={[styles.banner, styles.bannerOk]}>Approved: {rupees(d.approvedAmount)} off.{d.managerNote ? ` "${d.managerNote}"` : ''}</Text> : null}
                {d.status === 'rejected' ? <Text style={[styles.banner, styles.bannerNo]}>Rejected.{d.managerNote ? ` "${d.managerNote}"` : ''} The full price applies.</Text> : null}

                {d.status !== 'approved' ? (
                  <Pressable onPress={onSendDiscount} disabled={sending || d.status === 'pending'} accessibilityRole="button" style={[styles.sendBtn, (sending || d.status === 'pending') && styles.sendOff]}>
                    {sending ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.sendText}>{d.status === 'pending' ? 'Waiting for approval' : 'Send to branch manager'}</Text>}
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>

          <SectionTitle icon="receipt" title="Payment Mode" />
          {modeChips}
          <View style={styles.two}>
            <View style={styles.flex}>
              <Labeled label="Advance amount" required error={errors.advance} hint={payment.minAdvance > 0 ? `Minimum advance: ${rupees(payment.minAdvance)}` : undefined}>
                <IconInput value={payment.advance} onChangeText={t => set({ advance: t.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" placeholder="0" invalid={!!errors.advance} />
              </Labeled>
            </View>
            {modeFields?.[0]}
          </View>
          {modeFields && modeFields.length > 1 ? <View style={styles.two}>{modeFields.slice(1)}</View> : null}

          <View style={styles.summary}>
            <Row label="Total" value={rupees(payable)} />
            {payment.discount.status === 'approved' ? <Row label="Discount (approved)" value={`− ${rupees(payment.discount.approvedAmount)}`} /> : null}
            <Row label="Paying now" value={rupees(advance)} />
            <View style={styles.sep} />
            <Row label="Balance" value={rupees(Math.max(0, payable - advance))} strong />
          </View>
          <Text style={styles.note}>On "Save & send terms" the payment is saved and the terms & conditions are sent to {phone} by SMS.</Text>
        </>
      ) : (
        <>
          <SectionTitle icon="target" title="Consultation type" />
          <ToggleRow value={payment.freeConsultation} onChange={v => set({ freeConsultation: v })} title="Free consultation" right={payment.freeConsultation ? 'On · no fee collected (₹0)' : 'Off · collect the consultation fee'} />
          {!payment.freeConsultation ? (
            <>
              <Labeled label="Consultation fee" required error={errors.fee}>
                <IconInput value={payment.consultationFee} onChangeText={t => set({ consultationFee: t.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" placeholder={String(payment.defaultConsultationFee)} invalid={!!errors.fee} />
              </Labeled>
              <SectionTitle icon="receipt" title="Payment Mode" />
              {modeChips}
              {modeFields ? <View style={styles.two}>{modeFields}</View> : null}
            </>
          ) : null}
          <View style={styles.summary}>
            <Row label="Treatment suggested" value={rupees(payment.total)} />
            <Row label="Free consultation" value={payment.freeConsultation ? 'No charge' : rupees(num(payment.consultationFee))} accent />
          </View>
          <Text style={styles.note}>
            {payment.freeConsultation
              ? 'On "Save free consultation" no fee is collected and this record moves to Nill Card (view only). No terms SMS or invoice is sent.'
              : 'The consultation fee is saved and this record moves to Nill Card (view only). No terms SMS or treatment invoice is sent.'}
          </Text>
        </>
      )}
    </View>
  );
};

const Row = ({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sumRow}>
      <Text style={[styles.sumLabel, strong && styles.sumStrong]}>{label}</Text>
      <Text style={[styles.sumValue, strong && styles.sumStrong, accent && styles.sumAccent]}>{value}</Text>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    wrap: { gap: 14 },
    table: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
    tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
    thead: { backgroundColor: c.primarySoft },
    trLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    th: { fontSize: 11.5, fontWeight: '800', color: c.primarySoftText },
    td: { fontSize: 12.5, color: c.text },
    bold: { fontWeight: '800' },
    cName: { flex: 2.2 },
    cNum: { flex: 1.4, textAlign: 'right' },
    cSmall: { flex: 0.9, textAlign: 'right' },
    totalRow: { backgroundColor: c.primarySoft, justifyContent: 'space-between' },
    totalLabel: { fontSize: 13.5 },
    totalValue: { fontSize: 15 },
    choices: { gap: 10 },
    panel: { borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.primarySoft, padding: 10, gap: 10 },
    panelBody: { gap: 12 },
    seg: { flexDirection: 'row', gap: 8 },
    segItem: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    segOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    segText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    segTextOn: { color: c.primarySoftText },
    two: { flexDirection: 'row', gap: 12 },
    pay: { minHeight: 46, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    payOff: { fontSize: 11.5, color: c.textSecondary },
    payValue: { fontSize: 15, fontWeight: '800', color: c.text },
    banner: { fontSize: 12.5, fontWeight: '700', padding: 10, borderRadius: 10, overflow: 'hidden' },
    bannerWait: { color: c.tintOrange, backgroundColor: c.tintOrangeBg },
    bannerOk: { color: c.successText, backgroundColor: c.successSoft },
    bannerNo: { color: c.error, backgroundColor: c.errorBackground },
    sendBtn: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    sendOff: { opacity: 0.55 },
    sendText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
    modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    mode: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40, borderRadius: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    modeOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    modeText: { fontSize: 13, fontWeight: '700', color: c.text },
    modeTextOn: { color: c.primarySoftText },
    summary: { padding: 14, gap: 10, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sumLabel: { fontSize: 14, color: c.text },
    sumValue: { fontSize: 14, fontWeight: '800', color: c.text },
    sumStrong: { fontSize: 15.5, fontWeight: '800', color: c.primarySoftText },
    sumAccent: { color: c.primary },
    sep: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    note: { fontSize: 12, color: c.textSecondary, lineHeight: 17 },
  });

export default memo(PaymentStep);
