import React, { memo, ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CheckIcon, ClockIcon, ReceiptIcon, UserIcon } from '../../../../shared/icons/Icons';
import { TermsStatus } from '../../model/consultation.types';
import { SectionTitle } from '../components/ui';

interface Props {
  terms: TermsStatus;
  busy: boolean;
  onCheck: () => void;
  onResend: () => void;
  onAcceptInPerson: () => void;
}

const when = (iso: string) => {
  if (!iso) {
    return '';
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
};

/** Step 5: terms SMS sent, accepted by the customer, invoice made, customer created */
const TermsStep = ({ terms, busy, onCheck, onResend, onAcceptInPerson }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  if (terms.outcome === 'nill_card') {
    return (
      <View style={styles.wrap}>
        <SectionTitle icon="check" title="Saved as Nill Card" />
        <View style={styles.nill}>
          <Text style={styles.nillTitle}>Consultation saved</Text>
          <Text style={styles.nillText}>No treatment was taken now, so no terms SMS or invoice is sent. This record is in Nill Card (view only).</Text>
        </View>
      </View>
    );
  }

  const sent = terms.smsState === 'sent';
  const accepted = terms.acceptedState === 'accepted';
  const invoice = terms.invoiceState === 'generated';
  const customer = terms.customerState === 'created';

  const cards: { key: string; title: string; sub: string; done: boolean; icon: ReactNode }[] = [
    { key: 'sms', title: sent ? 'SMS sent' : 'SMS not sent', sub: sent ? when(terms.smsSentAt) : 'Tap Resend SMS', done: sent, icon: <CheckIcon color={colors.onPrimary} size={18} strokeWidth={3} /> },
    {
      key: 'terms',
      title: accepted ? 'Terms accepted' : 'Terms accepted',
      sub: accepted ? `${when(terms.acceptedAt)}${terms.acceptedMethod ? ` · ${terms.acceptedMethod}` : ''}` : 'Waiting for the customer',
      done: accepted,
      icon: accepted ? <CheckIcon color={colors.onPrimary} size={18} strokeWidth={3} /> : <ClockIcon color={colors.textSecondary} size={18} />,
    },
    {
      key: 'invoice',
      title: 'Invoice',
      sub: invoice ? terms.invoiceNumber || 'Generated' : 'Generated after acceptance',
      done: invoice,
      icon: invoice ? <CheckIcon color={colors.onPrimary} size={18} strokeWidth={3} /> : <ReceiptIcon color={colors.textSecondary} size={18} />,
    },
    {
      key: 'customer',
      title: 'Customer',
      sub: customer ? terms.customerId || 'Created' : 'Not created yet',
      done: customer,
      icon: customer ? <CheckIcon color={colors.onPrimary} size={18} strokeWidth={3} /> : <UserIcon color={colors.textSecondary} size={18} />,
    },
  ];

  return (
    <View style={styles.wrap}>
      <SectionTitle icon="shield" title="Terms & Conditions" />
      <View style={styles.cards}>
        {cards.map(c => (
          <View key={c.key} style={[styles.card, c.done && styles.cardDone]}>
            <View style={[styles.mark, c.done && styles.markDone]}>{c.icon}</View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.cardSub}>{c.sub}</Text>
            </View>
          </View>
        ))}
      </View>

      {accepted ? null : (
        <View style={styles.actions}>
          <Pressable onPress={onCheck} disabled={busy} accessibilityRole="button" style={styles.btn}>
            <Text style={styles.btnText}>Check status</Text>
          </Pressable>
          <Pressable onPress={onResend} disabled={busy} accessibilityRole="button" style={styles.btn}>
            <Text style={styles.btnText}>Resend SMS</Text>
          </Pressable>
          <Pressable onPress={onAcceptInPerson} disabled={busy} accessibilityRole="button" style={[styles.btn, styles.btnPrimary]}>
            {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.btnText, styles.btnPrimaryText]}>Accepted in person</Text>}
          </Pressable>
        </View>
      )}

      {terms.link ? (
        <Text style={styles.linkRow}>
          Customer link:{' '}
          <Text style={styles.link} onPress={() => Linking.openURL(terms.link).catch(() => undefined)} selectable>
            {terms.link}
          </Text>
        </Text>
      ) : null}
      {invoice && terms.invoiceUrl ? (
        <Pressable onPress={() => Linking.openURL(terms.invoiceUrl).catch(() => undefined)} accessibilityRole="button" style={[styles.btn, styles.btnPrimary]}>
          <Text style={[styles.btnText, styles.btnPrimaryText]}>Open invoice</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    wrap: { gap: 14 },
    cards: { gap: 10 },
    card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    cardDone: { borderColor: c.primary, backgroundColor: c.primarySoft },
    mark: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip },
    markDone: { backgroundColor: c.primary },
    cardTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    cardSub: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    btn: { minHeight: 42, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    btnText: { fontSize: 13.5, fontWeight: '800', color: c.text },
    btnPrimary: { backgroundColor: c.primary, borderColor: c.primary },
    btnPrimaryText: { color: c.onPrimary },
    linkRow: { fontSize: 12.5, color: c.textSecondary, lineHeight: 18 },
    link: { color: c.primary, textDecorationLine: 'underline' },
    nill: { padding: 16, gap: 6, borderRadius: 16, backgroundColor: c.successSoft },
    nillTitle: { fontSize: 15, fontWeight: '800', color: c.successText },
    nillText: { fontSize: 13, color: c.successText, lineHeight: 19 },
  });

export default memo(TermsStep);
