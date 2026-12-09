import React, { memo, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { cardShadow } from '../../../shared/ui/tint';
import {
  addDays,
  Appointment,
  AppointmentFormOptions,
  dateKey,
  doctorsFree,
  formatTime,
  freeSlotsOf,
  fromKey,
  Gender,
  isSlotFull,
  isSlotPast,
  Period,
  PERIODS,
  SLOT_MINUTES,
  slotsOf,
} from '../model/appointments';
import { AppointmentsService } from '../service/appointmentsService';

const GENDERS: { key: Gender; label: string }[] = [
  { key: 'male', label: 'Male' },
  { key: 'female', label: 'Female' },
  { key: 'other', label: 'Other' },
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const Field = ({
  label,
  required,
  error,
  styles,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  styles: ReturnType<typeof makeStyles>;
  children: ReactNode;
}) => (
  <View style={styles.field}>
    <Text style={styles.label}>
      {label}
      {required ? <Text style={styles.required}> *</Text> : null}
    </Text>
    {children}
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
);

/**
 * Add appointment: mobile number first (a returning visitor's details fill in), then the
 * person, then the booking: day -> time of day -> free slot -> branch -> doctor.
 * Booked, past and doctor-less slots are greyed out. Same on iOS and Android.
 */
const AddAppointmentScreen = ({ navigation }: ScreenProps<'AddAppointment'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState<AppointmentFormOptions>({ branches: [], doctors: [], sources: [] });
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [existing, setExisting] = useState<Appointment[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [age, setAge] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [source, setSource] = useState('');
  const [date, setDate] = useState(() => dateKey(new Date()));
  const [period, setPeriod] = useState<Period>('morning');
  const [time, setTime] = useState('');
  const [branch, setBranch] = useState('');
  const [doctor, setDoctor] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [welcomeBack, setWelcomeBack] = useState(false);

  // GET appointments/form: branch / doctor / source options
  useEffect(() => {
    const c = new AbortController();
    setOptionsLoading(true);
    setOptionsError(null);
    AppointmentsService.formOptions(c.signal)
      .then(o => setOptions(o))
      .catch(e => {
        if (!c.signal.aborted) {
          setOptionsError(e instanceof Error ? e.message : 'Could not load the form.');
        }
      })
      .finally(() => {
        if (!c.signal.aborted) {
          setOptionsLoading(false);
        }
      });
    return () => c.abort();
  }, [reloadKey]);

  // GET appointments?date= : what is already booked that day (drives free / full slots)
  useEffect(() => {
    const c = new AbortController();
    AppointmentsService.list({ date, perPage: 100 }, c.signal)
      .then(p => setExisting(p.items))
      .catch(() => {
        if (!c.signal.aborted) {
          setExisting([]);
        }
      });
    return () => c.abort();
  }, [date, reloadKey]);

  const onPhone = useCallback((text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 10);
    setPhone(digits);
    setWelcomeBack(false);
    if (digits.length === 10) {
      // A returning visitor: GET appointments?search=<phone> and load the details we already have
      AppointmentsService.list({ search: digits, perPage: 1 })
        .then(p => {
          const prev = p.items.find(a => a.phone === digits);
          if (prev) {
            setName(n => n || prev.name);
            setEmail(e => e || prev.email || '');
            setGender(g => g || prev.gender || '');
            setAge(a => a || prev.age || '');
            setAddress(a => a || prev.address || '');
            setPincode(x => x || prev.pincode || '');
            setSource(x => x || prev.source || '');
            setWelcomeBack(true);
          }
        })
        .catch(() => undefined);
    }
  }, []);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)), []);
  const doctorNames = useMemo(() => options.doctors.map(d => d.value), [options.doctors]);
  const doctors = useMemo(
    () => (time ? options.doctors.filter(d => doctorsFree(existing, date, time, doctorNames).includes(d.value)) : []),
    [existing, date, time, options.doctors, doctorNames],
  );

  const errors = {
    phone: /^\d{10}$/.test(phone) ? '' : 'Enter a 10-digit mobile number',
    name: name.trim() ? '' : 'Enter the name',
    time: time ? '' : 'Pick a time slot',
    doctor: doctor.trim() ? '' : 'Pick a doctor',
    branch: branch.trim() ? '' : 'Pick a branch',
  };
  const valid = !errors.phone && !errors.name && !errors.time && !errors.doctor && !errors.branch;

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      // POST appointments
      await AppointmentsService.create({
      name: name.trim(),
      phone,
      email: email.trim() || undefined,
      gender: gender || undefined,
      age: age || undefined,
      address: address.trim() || undefined,
      pincode: pincode || undefined,
      source: source || undefined,
      date,
      time,
      branch,
      doctor,
      notes: notes.trim() || undefined,
      });
      AppAlert.show('Appointment booked', `${name.trim()} · ${fromKey(date).toDateString()} · ${formatTime(time)}`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      AppAlert.show('Could not book', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [saving, valid, name, phone, email, gender, age, address, pincode, source, date, time, branch, doctor, notes, navigation]);

  const inputProps = (extra?: TextInputProps) => ({
    placeholderTextColor: colors.placeholder,
    style: styles.input,
    ...extra,
  });

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      >
        {optionsLoading || optionsError ? (
          <View style={styles.disabledBox}>
            {optionsLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Pressable onPress={() => setReloadKey(k => k + 1)} accessibilityRole="button">
                <Text style={styles.disabledText}>{optionsError} Tap to retry.</Text>
              </Pressable>
            )}
          </View>
        ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Mobile number */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Field label="Mobile no" required error={submitted ? errors.phone : ''} styles={styles}>
              <View style={[styles.phoneRow, submitted && !!errors.phone && styles.inputError]}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  {...inputProps({ placeholder: '10 digit mobile number', keyboardType: 'number-pad', maxLength: 10 })}
                  style={styles.phoneInput}
                  value={phone}
                  onChangeText={onPhone}
                />
              </View>
              <Text style={styles.hint}>
                {welcomeBack
                  ? 'Welcome back: details filled in from the last visit.'
                  : "A previous visitor's details load automatically."}
              </Text>
            </Field>
          </View>

          {/* 2. Personal information */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Personal information</Text>
            <Field label="Name" required error={submitted ? errors.name : ''} styles={styles}>
              <TextInput {...inputProps({ placeholder: 'Full name', autoCapitalize: 'words' })} value={name} onChangeText={setName} />
            </Field>
            <Field label="E-mail ID" styles={styles}>
              <TextInput
                {...inputProps({ placeholder: 'name@example.com', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false })}
                value={email}
                onChangeText={setEmail}
              />
            </Field>
            <Field label="Gender" styles={styles}>
              <View style={styles.chips}>
                {GENDERS.map(g => {
                  const active = gender === g.key;
                  return (
                    <Pressable
                      key={g.key}
                      onPress={() => setGender(g.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{g.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>
            <View style={styles.twoCols}>
              <View style={styles.col}>
                <Field label="Age" styles={styles}>
                  <TextInput
                    {...inputProps({ placeholder: 'Years', keyboardType: 'number-pad', maxLength: 3 })}
                    value={age}
                    onChangeText={t => setAge(t.replace(/\D/g, ''))}
                  />
                </Field>
              </View>
              <View style={styles.col}>
                <Field label="Pincode" styles={styles}>
                  <TextInput
                    {...inputProps({ placeholder: '6 digits', keyboardType: 'number-pad', maxLength: 6 })}
                    value={pincode}
                    onChangeText={t => setPincode(t.replace(/\D/g, ''))}
                  />
                </Field>
              </View>
            </View>
            <Field label="Address" styles={styles}>
              <TextInput {...inputProps({ placeholder: 'Address' })} value={address} onChangeText={setAddress} />
            </Field>
            {options.sources.length > 0 ? (
            <Field label="How did you hear about us?" styles={styles}>
              <View style={styles.chips}>
                {options.sources.map(o => {
                  const s = o.value;
                  const active = source === s;
                  return (
                    <Pressable
                      key={s}
                      onPress={() => setSource(s)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>
            ) : null}
          </View>

          {/* 3. Appointment */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Appointment</Text>

            <Field label="Date" required styles={styles}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
                {days.map(d => {
                  const key = dateKey(d);
                  const active = key === date;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => {
                        setDate(key);
                        setTime('');
                        setDoctor('');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.dayChip, active && styles.dayChipActive]}
                    >
                      <Text style={[styles.dayName, active && styles.dayTextActive]}>{DAY_NAMES[d.getDay()]}</Text>
                      <Text style={[styles.dayNum, active && styles.dayTextActive]}>{d.getDate()}</Text>
                      <Text style={[styles.dayMonth, active && styles.dayTextActive]}>
                        {d.toLocaleDateString('en-IN', { month: 'short' })}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Field>

            <Field label="Time" required error={submitted ? errors.time : ''} styles={styles}>
              <View style={styles.periods}>
                {PERIODS.map(p => {
                  const active = p.key === period;
                  const free = freeSlotsOf(existing, date, p.key, doctorNames).length;
                  return (
                    <Pressable
                      key={p.key}
                      onPress={() => {
                        setPeriod(p.key);
                        setTime('');
                        setDoctor('');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.period, active && styles.periodActive]}
                    >
                      <Text style={[styles.periodTitle, active && styles.periodTitleActive]}>{p.label}</Text>
                      <Text style={styles.periodRange}>{p.range}</Text>
                      <Text style={[styles.periodFree, free === 0 && styles.periodFull]}>{free} free</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.chips}>
                {slotsOf(period).map(t => {
                  const disabled = isSlotPast(date, t) || isSlotFull(existing, date, t, doctorNames);
                  const active = t === time;
                  return (
                    <Pressable
                      key={t}
                      disabled={disabled}
                      onPress={() => {
                        setTime(t);
                        setDoctor('');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active, disabled }}
                      style={[styles.slot, active && styles.chipActive, disabled && styles.slotOff]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive, disabled && styles.slotOffText]}>
                        {formatTime(t)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.hint}>
                Each visit takes {SLOT_MINUTES} minutes. Greyed slots are booked, past or have no doctor free.
              </Text>
            </Field>

            <Field label="Branch" required error={submitted ? errors.branch : ''} styles={styles}>
              {options.branches.length > 0 ? (
                <View style={styles.chips}>
                  {options.branches.map(o => {
                    const active = o.value === branch;
                    return (
                      <Pressable
                        key={o.value}
                        onPress={() => setBranch(o.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextInput {...inputProps({ placeholder: 'Branch name' })} value={branch} onChangeText={setBranch} />
              )}
            </Field>

            <Field label="Doctor" required error={submitted ? errors.doctor : ''} styles={styles}>
              {options.doctors.length === 0 ? (
                <TextInput {...inputProps({ placeholder: 'Doctor name' })} value={doctor} onChangeText={setDoctor} />
              ) : time ? (
                <View style={styles.chips}>
                  {doctors.map(d => {
                    const active = d.value === doctor;
                    return (
                      <Pressable
                        key={d.value}
                        onPress={() => setDoctor(d.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{d.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.disabledBox}>
                  <Text style={styles.disabledText}>Pick date and time first</Text>
                </View>
              )}
            </Field>

            <Field label="Notes" styles={styles}>
              <TextInput
                {...inputProps({ placeholder: 'Anything the doctor should know', multiline: true, textAlignVertical: 'top' })}
                style={[styles.input, styles.multiline]}
                value={notes}
                onChangeText={setNotes}
              />
            </Field>
          </View>
        </ScrollView>
        )}

        <View style={[styles.saveBar, cardShadow(colors, isDark, true), { paddingBottom: insets.bottom + 12 }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={save}
            accessibilityRole="button"
            accessibilityLabel="Create and start consultation"
            style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
          >
            <Text style={styles.saveText}>Create & start consultation</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    content: { padding: 16, gap: 14, paddingBottom: 24 },
    card: {
      borderRadius: 20,
      padding: 16,
      gap: 16,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.text },
    field: { gap: 8 },
    label: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    required: { color: c.error },
    error: { fontSize: 12, color: c.error },
    hint: { fontSize: 12, color: c.textSecondary },
    input: {
      minHeight: 48,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === 'ios' ? 13 : 10,
      fontSize: 15,
      color: c.text,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    inputError: { borderColor: c.error },
    multiline: { minHeight: 84 },
    phoneRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    prefix: {
      paddingHorizontal: 14,
      fontSize: 15,
      fontWeight: '700',
      color: c.text,
      borderRightWidth: 1,
      borderRightColor: c.inputBorder,
    },
    phoneInput: {
      flex: 1,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === 'ios' ? 13 : 10,
      fontSize: 15,
      color: c.text,
    },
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
    kindSwitch: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 16, backgroundColor: c.mutedChip },
    kindItem: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    kindItemActive: { backgroundColor: c.primary },
    kindText: { fontSize: 14, fontWeight: '800', color: c.textSecondary },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    chipTextActive: { color: c.buttonText },

    daysRow: { gap: 8 },
    dayChip: {
      width: 58,
      paddingVertical: 10,
      borderRadius: 16,
      alignItems: 'center',
      gap: 2,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    dayChipActive: { backgroundColor: c.primary, borderColor: c.primary },
    dayName: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    dayNum: { fontSize: 18, fontWeight: '800', color: c.text },
    dayMonth: { fontSize: 11, color: c.textSecondary },
    dayTextActive: { color: c.buttonText },

    periods: { flexDirection: 'row', gap: 8 },
    period: {
      flex: 1,
      padding: 10,
      gap: 2,
      borderRadius: 16,
      backgroundColor: c.inputBackground,
      borderWidth: 1.5,
      borderColor: c.inputBorder,
    },
    periodActive: { borderColor: c.brandGreen, backgroundColor: c.successSoft },
    periodTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    periodTitleActive: { color: c.successText },
    periodRange: { fontSize: 11, color: c.textSecondary },
    periodFree: { fontSize: 12, fontWeight: '800', color: c.successText, marginTop: 2 },
    periodFull: { color: c.textSecondary },

    slot: {
      minWidth: 100,
      paddingHorizontal: 14,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    slotOff: { opacity: 0.45 },
    slotOffText: { textDecorationLine: 'line-through' },
    disabledBox: {
      minHeight: 48,
      borderRadius: 14,
      justifyContent: 'center',
      paddingHorizontal: 14,
      backgroundColor: c.mutedChip,
    },
    disabledText: { fontSize: 14, color: c.textSecondary },

    saveBar: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 16,
      paddingTop: 12,
      backgroundColor: c.card,
    },
    cancelBtn: {
      paddingHorizontal: 20,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.mutedChip,
    },
    cancelText: { fontSize: 15, fontWeight: '800', color: c.textSecondary },
    saveBtn: {
      flex: 1,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    saveText: { fontSize: 16, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  });

export default memo(AddAppointmentScreen);
