import React, { memo, ReactNode, useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { CalendarIcon, CheckIcon, StethoscopeIcon, UsersIcon } from '../../../shared/icons/Icons';
import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { SearchIcon } from '../../leads/view/components/leadIcons';
import {
  confirmNillCard,
  Customer,
  dateKey,
  findCustomer,
  formatDate,
  isTreatmentDone,
  rescheduleSitting,
  rupees,
  Sitting,
  SittingStatus,
  SERVICES,
  startTreatment,
  useCustomers,
} from '../model/customers';

const SITTING_TINT: Record<SittingStatus, Tint> = { completed: 'green', missed: 'pink', upcoming: 'blue' };
const SITTING_LABEL: Record<SittingStatus, string> = { completed: 'COMPLETED', missed: 'MISSED', upcoming: 'UPCOMING' };
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Add Treatment, step by step: find the customer (ID or mobile) -> their details load ->
 * if a course is running, see its sittings and reschedule; if not, start a course or
 * confirm a Nill Card consultation. Same on iOS and Android.
 */
const AddTreatmentScreen = ({ navigation }: ScreenProps<'AddTreatment'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const customers = useCustomers();

  const [query, setQuery] = useState('');
  const [foundId, setFoundId] = useState('');
  const [notFound, setNotFound] = useState(false);

  // New course form
  const [treatment, setTreatment] = useState('');
  const [sittings, setSittings] = useState(5);
  const [amount, setAmount] = useState('');
  const [paid, setPaid] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [resched, setResched] = useState<number | null>(null);

  const customer = customers.find(c => c.id === foundId);
  const running = customer && !isTreatmentDone(customer.treatment);

  const find = useCallback(() => {
    const hit = findCustomer(customers, query);
    setNotFound(!hit);
    setFoundId(hit?.id ?? '');
    setSubmitted(false);
  }, [customers, query]);

  const amountNum = Number(amount) || 0;
  const paidNum = Number(paid) || 0;
  const errors = {
    treatment: treatment ? '' : 'Pick a treatment',
    amount: amountNum > 0 ? '' : 'Enter the amount',
    paid: paidNum <= amountNum ? '' : 'Paid cannot be more than the amount',
  };

  const start = useCallback(() => {
    setSubmitted(true);
    if (!customer || errors.treatment || errors.amount || errors.paid) {
      return;
    }
    startTreatment({ customerId: customer.id, treatment, sittings, amount: amountNum, paid: paidNum });
    AppAlert.show('Treatment started', `${customer.name} · ${treatment} · ${sittings} sittings`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  }, [customer, errors.treatment, errors.amount, errors.paid, treatment, sittings, amountNum, paidNum, navigation]);

  const nill = useCallback(() => {
    if (!customer) {
      return;
    }
    confirmNillCard(customer.id);
    AppAlert.show('Consultation confirmed', `${customer.name} · Nill Card consultation`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  }, [customer, navigation]);

  const days = useMemo(
    () =>
      Array.from({ length: 21 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return { value: dateKey(d), label: `${DAY_NAMES[d.getDay()]}, ${formatDate(dateKey(d))}` };
      }),
    [],
  );

  const digits = (setter: (v: string) => void) => (t: string) => setter(t.replace(/[^\d.]/g, '').slice(0, 9));

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Find */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Field label="Customer ID or mobile no" required>
              <View style={styles.searchRow}>
                <View style={styles.searchBox}>
                  <SearchIcon color={colors.textSecondary} size={17} />
                  <TextInput
                    value={query}
                    onChangeText={t => {
                      setQuery(t);
                      setNotFound(false);
                    }}
                    onSubmitEditing={find}
                    placeholder="e.g. CUST00004 or 9000000011"
                    placeholderTextColor={colors.placeholder}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={styles.searchInput}
                  />
                </View>
                <Pressable
                  onPress={find}
                  disabled={!query.trim()}
                  accessibilityRole="button"
                  accessibilityLabel="Find customer"
                  style={({ pressed }) => [styles.findBtn, !query.trim() && styles.findOff, pressed && styles.pressed]}
                >
                  <Text style={styles.findText}>Find</Text>
                </Pressable>
              </View>
            </Field>
            {notFound ? <Text style={styles.notFound}>No customer found for "{query.trim()}".</Text> : null}
          </View>

          {customer ? (
            <>
              <View style={styles.banner}>
                <UsersIcon color={colors.successText} size={16} />
                <Text style={styles.bannerText}>
                  Existing customer <Text style={styles.bannerStrong}>{customer.id}</Text> - details loaded.
                </Text>
              </View>

              <PersonalCard customer={customer} />

              {running && customer.treatment ? (
                <CurrentCard customer={customer} onReschedule={setResched} />
              ) : (
                <>
                  {/* New course */}
                  <View style={[styles.card, cardShadow(colors, isDark, false)]}>
                    <View style={styles.titleRow}>
                      <StethoscopeIcon color={colors.primary} size={17} />
                      <Text style={styles.cardTitle}>Add a treatment</Text>
                    </View>

                    <Field label="Treatment" required error={submitted ? errors.treatment : ''}>
                      <View style={styles.chips}>
                        {SERVICES.map(s => {
                          const active = s === treatment;
                          return (
                            <Pressable
                              key={s}
                              onPress={() => setTreatment(s)}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </Field>

                    <Field label="Sittings">
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => setSittings(n => Math.max(1, n - 1))}
                          accessibilityRole="button"
                          accessibilityLabel="Fewer sittings"
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepText}>-</Text>
                        </Pressable>
                        <Text style={styles.stepValue}>{sittings}</Text>
                        <Pressable
                          onPress={() => setSittings(n => Math.min(12, n + 1))}
                          accessibilityRole="button"
                          accessibilityLabel="More sittings"
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepText}>+</Text>
                        </Pressable>
                      </View>
                    </Field>

                    <View style={styles.twoCols}>
                      <View style={styles.col}>
                        <Field label="Total (₹)" required error={submitted ? errors.amount : ''}>
                          <TextInput
                            value={amount}
                            onChangeText={digits(setAmount)}
                            placeholder="0"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="decimal-pad"
                            style={[styles.input, submitted && !!errors.amount && styles.inputError]}
                          />
                        </Field>
                      </View>
                      <View style={styles.col}>
                        <Field label="Paid now (₹)" error={submitted ? errors.paid : ''}>
                          <TextInput
                            value={paid}
                            onChangeText={digits(setPaid)}
                            placeholder="0"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="decimal-pad"
                            style={[styles.input, submitted && !!errors.paid && styles.inputError]}
                          />
                        </Field>
                      </View>
                    </View>

                    <Pressable
                      onPress={start}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.primaryText}>Start treatment</Text>
                    </Pressable>
                  </View>

                  {/* Nill Card */}
                  <View style={[styles.card, cardShadow(colors, isDark, false)]}>
                    <Text style={styles.cardTitle}>Nill Card consultation</Text>
                    <Text style={styles.muted}>Only a consultation today, no treatment and no bill.</Text>
                    <Pressable
                      onPress={nill}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}
                    >
                      <CheckIcon color={colors.primary} size={16} />
                      <Text style={styles.outlineText}>Confirm consultation</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {resched !== null && customer ? (
        <PickerSheet
          visible
          title={`Reschedule sitting ${resched}`}
          options={days}
          selected=""
          onSelect={value => rescheduleSitting(customer.id, resched, value)}
          onClose={() => setResched(null)}
        />
      ) : null}
    </View>
  );
};

/* ---------------- parts ---------------- */

const Info = memo(({ label, value }: { label: string; value: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
});

const Card = ({ children }: { children: ReactNode }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return <View style={[styles.card, cardShadow(colors, isDark, false)]}>{children}</View>;
};

const PersonalCard = memo(({ customer: c }: { customer: Customer }) => {
  const styles = useThemedStyles(makeStyles);
  const gender = c.gender ? c.gender[0].toUpperCase() + c.gender.slice(1) : '-';
  return (
    <Card>
      <Text style={styles.cardTitle}>Personal information</Text>
      <View style={styles.infoGrid}>
        <Info label="Name" value={c.name} />
        <Info label="Gender" value={gender} />
        <Info label="Age" value={c.age ? `${c.age}` : '-'} />
        <Info label="Mobile" value={`+91 ${c.phone}`} />
        <Info label="E-mail" value={c.email ?? '-'} />
        <Info label="Pincode" value={c.pincode ?? '-'} />
        <Info label="Address" value={c.address ?? '-'} />
      </View>
    </Card>
  );
});

const CurrentCard = memo(
  ({ customer, onReschedule }: { customer: Customer; onReschedule: (no: number) => void }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const t = customer.treatment!;
    const done = t.sittings.filter(s => s.status === 'completed').length;

    return (
      <Card>
        <View style={styles.titleRow}>
          <StethoscopeIcon color={colors.primary} size={17} />
          <Text style={[styles.cardTitle, styles.flex]}>Current treatment</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>In progress</Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <Info label="Treatment" value={t.name} />
          <Info label="Sittings" value={`${done} of ${t.sittings.length} completed`} />
          <Info label="Paid / total" value={`${rupees(t.paid)} / ${rupees(t.total)}`} />
        </View>

        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(done / t.sittings.length) * 100}%` }]} />
        </View>

        <View style={styles.sittings}>
          {t.sittings.map((s, i) => (
            <SittingRow key={s.no} sitting={s} last={i === t.sittings.length - 1} onReschedule={onReschedule} />
          ))}
        </View>

        <Text style={styles.muted}>Another treatment can be added once this one is completed.</Text>
      </Card>
    );
  },
);

const SittingRow = memo(
  ({ sitting: s, last, onReschedule }: { sitting: Sitting; last: boolean; onReschedule: (no: number) => void }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const tint = getTint(colors, SITTING_TINT[s.status]);
    const detail =
      s.status === 'completed'
        ? `Completed ${formatDate(s.date)}${s.doctor ? ` · ${s.doctor}` : ''}`
        : `${formatDate(s.date)} · ${s.time}`;

    return (
      <View style={styles.sitRow}>
        <View style={styles.sitLeft}>
          <View style={[styles.sitCircle, { backgroundColor: tint.fg }]}>
            {s.status === 'completed' ? (
              <CheckIcon color={colors.buttonText} size={16} />
            ) : (
              <Text style={styles.sitNo}>{s.no}</Text>
            )}
          </View>
          {!last ? <View style={styles.sitLine} /> : null}
        </View>

        <View style={[styles.sitCard, { backgroundColor: tint.bg }]}>
          <View style={styles.sitTop}>
            <Text style={styles.sitTitle}>Sitting {s.no}</Text>
            <View style={[styles.sitChip, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sitChipText, { color: tint.fg }]}>{SITTING_LABEL[s.status]}</Text>
            </View>
          </View>
          <Text style={styles.sitDetail}>{detail}</Text>
          {s.status !== 'completed' ? (
            <Pressable
              onPress={() => onReschedule(s.no)}
              accessibilityRole="button"
              accessibilityLabel={`Reschedule sitting ${s.no}`}
              style={({ pressed }) => [styles.resched, pressed && styles.pressed]}
            >
              <CalendarIcon color={colors.primary} size={14} />
              <Text style={styles.reschedText}>Reschedule</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  },
);

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    content: { padding: 16, gap: 14 },
    pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
    card: {
      borderRadius: 22,
      padding: 18,
      gap: 16,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cardTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    muted: { fontSize: 12.5, lineHeight: 18, color: c.textSecondary },

    searchRow: { flexDirection: 'row', gap: 10 },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 50,
      paddingHorizontal: 14,
      borderRadius: 14,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    searchInput: { flex: 1, fontSize: 15, color: c.text, paddingVertical: 0 },
    findBtn: { paddingHorizontal: 22, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    findOff: { opacity: 0.45 },
    findText: { fontSize: 15, fontWeight: '800', color: c.buttonText },
    notFound: { fontSize: 13, color: c.error },

    banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 16, backgroundColor: c.successSoft },
    bannerText: { flex: 1, fontSize: 13.5, color: c.successText },
    bannerStrong: { fontWeight: '800' },

    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: 12 },
    info: { width: '47%', gap: 3 },
    infoLabel: { fontSize: 11.5, fontWeight: '600', color: c.textSecondary },
    infoValue: { fontSize: 14, fontWeight: '800', color: c.text },

    badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: c.primarySoft },
    badgeText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },
    track: { height: 7, borderRadius: 4, backgroundColor: c.mutedChip, overflow: 'hidden' },
    fill: { height: 7, borderRadius: 4, backgroundColor: c.brandGreen },

    sittings: { gap: 0 },
    sitRow: { flexDirection: 'row', gap: 12 },
    sitLeft: { alignItems: 'center', width: 36 },
    sitCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    sitNo: { fontSize: 14, fontWeight: '800', color: c.buttonText },
    sitLine: { flex: 1, width: 2, marginVertical: 2, backgroundColor: c.border },
    sitCard: { flex: 1, padding: 14, gap: 6, borderRadius: 16, marginBottom: 12 },
    sitTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    sitTitle: { fontSize: 15, fontWeight: '800', color: c.text },
    sitChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
    sitChipText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
    sitDetail: { fontSize: 12.5, color: c.textSecondary },
    resched: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 34,
      marginTop: 4,
      paddingHorizontal: 14,
      borderRadius: 17,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.primary,
    },
    reschedText: { fontSize: 13, fontWeight: '800', color: c.primary },

    input: {
      minHeight: 50,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === 'ios' ? 14 : 10,
      fontSize: 15,
      color: c.text,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    inputError: { borderColor: c.error },
    twoCols: { flexDirection: 'row', gap: 12 },
    col: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      paddingHorizontal: 14,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    chipTextActive: { color: c.buttonText },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip },
    stepText: { fontSize: 22, fontWeight: '800', color: c.text },
    stepValue: { minWidth: 32, textAlign: 'center', fontSize: 20, fontWeight: '800', color: c.text },

    primaryBtn: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 16, fontWeight: '800', color: c.buttonText },
    outlineBtn: {
      height: 50,
      borderRadius: 25,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderWidth: 1.5,
      borderColor: c.primary,
    },
    outlineText: { fontSize: 15, fontWeight: '800', color: c.primary },
  });

export default memo(AddTreatmentScreen);
