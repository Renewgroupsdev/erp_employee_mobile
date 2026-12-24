import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow } from '../../../shared/ui/tint';
import { ChevronDownIcon } from '../../leads/view/components/leadIcons';
import { AppointmentFormValues, AppointmentLookups, Availability, LocationKind, STATE_LABEL } from '../model/appointmentForm';
import { addDays, dateKey, formatTime, fromKey, Gender } from '../model/appointments';
import { AppointmentFormService } from '../service/appointmentFormService';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NO_LOOKUPS: AppointmentLookups = {
  genders: [],
  sources: [],
  kinds: [],
  locations: { branch: [], franchise: [] },
  slotMinutes: 45,
  bookingWindowDays: 14,
  defaultKind: 'branch',
  defaultLocationId: '',
};
const emptyValues = (l: AppointmentLookups = NO_LOOKUPS): AppointmentFormValues => ({
  phone: '',
  name: '',
  email: '',
  gender: '',
  age: '',
  address: '',
  pincode: '',
  source: '',
  kind: l.defaultKind,
  locationId: l.defaultLocationId,
  date: dateKey(new Date()),
  time: '',
  doctorId: '',
  notes: '',
});

type PickerKey = 'gender' | 'source' | 'location' | 'doctor';

/** Dropdown look: shows the value, opens a bottom sheet */
const Select = memo(
  ({ value, placeholder, onPress, disabled }: { value: string; placeholder: string; onPress: () => void; disabled?: boolean }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    return (
      <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={[styles.select, disabled && styles.selectOff]}>
        <Text style={[styles.selectText, !value && { color: colors.placeholder }]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <ChevronDownIcon color={colors.textSecondary} size={16} />
      </Pressable>
    );
  },
);

/**
 * Add / Edit appointment (pass `appointmentId` to edit). Everything comes from the API:
 * dropdowns (GET appointments/form), a returning visitor (GET appointments/lookup) and the free
 * slots + free doctors of the chosen day and branch / franchise (GET appointments/availability).
 * Order: mobile -> person -> date -> Branch / Franchise + location -> time slot -> doctor.
 */
const AddAppointmentScreen = ({ route, navigation }: ScreenProps<'AddAppointment'>) => {
  const appointmentId = route.params?.appointmentId;
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  const [lookups, setLookups] = useState<AppointmentLookups>(NO_LOOKUPS);
  const [form, setForm] = useState<AppointmentFormValues>(emptyValues());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [availability, setAvailability] = useState<Availability | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [period, setPeriod] = useState('');

  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [welcomeBack, setWelcomeBack] = useState(false);
  const visitorCtrl = useRef<AbortController | null>(null);

  const set = useCallback(<K extends keyof AppointmentFormValues>(key: K, value: AppointmentFormValues[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: appointmentId ? 'Edit appointment' : 'Add appointment' });
  }, [navigation, appointmentId]);

  // GET appointments/form?id=
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setLoadError(null);
    AppointmentFormService.form(appointmentId, c.signal)
      .then(data => {
        if (c.signal.aborted) {
          return;
        }
        setLookups(data.lookups);
        setForm(data.values ?? emptyValues(data.lookups));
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
  }, [appointmentId, attempt]);

  // GET appointments/availability whenever day / branch-franchise / location change
  const { date, kind, locationId } = form;
  useEffect(() => {
    if (loading || !date || !locationId) {
      setAvailability(null);
      return;
    }
    const c = new AbortController();
    setSlotsLoading(true);
    setSlotsError(null);
    AppointmentFormService.availability({ date, kind, locationId, excludeId: appointmentId }, c.signal)
      .then(a => {
        if (c.signal.aborted) {
          return;
        }
        setAvailability(a);
        setPeriod(prev => (a.periods.some(p => p.key === prev) ? prev : a.periods.find(p => p.free > 0)?.key ?? a.periods[0]?.key ?? ''));
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setAvailability(null);
          setSlotsError(e instanceof Error ? e.message : 'Could not load the time slots.');
        }
      })
      .finally(() => {
        if (!c.signal.aborted) {
          setSlotsLoading(false);
        }
      });
    return () => c.abort();
  }, [loading, date, kind, locationId, appointmentId, attempt]);

  const slotOf = useCallback(
    (time: string) => availability?.periods.flatMap(p => p.slots).find(s => s.time === time),
    [availability],
  );

  // A chosen time / doctor that the new availability no longer offers is cleared
  useEffect(() => {
    if (!availability || !form.time) {
      return;
    }
    const slot = slotOf(form.time);
    if (!slot || slot.state !== 'free') {
      setForm(prev => ({ ...prev, time: '', doctorId: '' }));
    } else if (form.doctorId && !slot.doctors.some(d => d.value === form.doctorId)) {
      setForm(prev => ({ ...prev, doctorId: '' }));
    }
  }, [availability, form.time, form.doctorId, slotOf]);

  const onPhone = useCallback(
    (text: string) => {
      const digits = text.replace(/\D/g, '').slice(0, 10);
      set('phone', digits);
      setWelcomeBack(false);
      visitorCtrl.current?.abort();
      if (digits.length === 10 && !appointmentId) {
        const c = new AbortController();
        visitorCtrl.current = c;
        AppointmentFormService.visitor(digits, c.signal)
          .then(p => {
            if (!p || c.signal.aborted) {
              return;
            }
            setForm(prev => ({
              ...prev,
              name: prev.name || p.name || '',
              email: prev.email || p.email || '',
              gender: prev.gender || p.gender || '',
              age: prev.age || p.age || '',
              address: prev.address || p.address || '',
              pincode: prev.pincode || p.pincode || '',
              source: prev.source || p.source || '',
            }));
            setWelcomeBack(true);
          })
          .catch(() => undefined);
      }
    },
    [set, appointmentId],
  );

  const days = useMemo(
    () => Array.from({ length: lookups.bookingWindowDays }, (_, i) => addDays(new Date(), i)),
    [lookups.bookingWindowDays],
  );
  const locations = lookups.locations[kind];
  const locationLabel = locations.find(l => l.value === locationId)?.label ?? '';
  const slot = form.time ? slotOf(form.time) : undefined;
  // Doctors free on the chosen day (union of all free slots); narrowed to the slot once a time is picked
  const dayDoctors = useMemo(() => {
    const seen = new Map<string, { value: string; label: string }>();
    (availability?.periods ?? []).forEach(p =>
      p.slots.forEach(s => {
        if (s.state === 'free') {
          s.doctors.forEach(d => seen.set(d.value, d));
        }
      }),
    );
    return Array.from(seen.values());
  }, [availability]);
  const doctors = useMemo(() => (slot ? slot.doctors : dayDoctors), [slot, dayDoctors]);
  const doctorLabel = doctors.find(d => d.value === form.doctorId)?.label ?? '';
  const activePeriod = availability?.periods.find(p => p.key === period);

  const errors = {
    phone: /^\d{10}$/.test(form.phone) ? '' : 'Enter a 10-digit mobile number',
    name: form.name.trim() ? '' : 'Enter the name',
    email: !form.email.trim() || /^\S+@\S+\.\S+$/.test(form.email.trim()) ? '' : 'Enter a valid e-mail',
    pincode: !form.pincode || /^\d{6}$/.test(form.pincode) ? '' : 'Pincode must be 6 digits',
    location: locationId ? '' : `Pick a ${kind}`,
    time: form.time ? '' : 'Pick a time slot',
    doctor: form.doctorId ? '' : 'Pick a doctor',
  };
  const valid = Object.values(errors).every(e => !e);

  const changeKind = useCallback(
    (next: LocationKind) => {
      if (next === kind) {
        return;
      }
      const list = lookups.locations[next];
      setForm(prev => ({ ...prev, kind: next, locationId: list.length === 1 ? list[0].value : '', time: '', doctorId: '' }));
    },
    [kind, lookups.locations],
  );

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      if (appointmentId) {
        await AppointmentFormService.update(appointmentId, form);
        AppAlert.show('Appointment updated', `${form.name.trim()} · ${fromKey(form.date).toDateString()} · ${formatTime(form.time)}`, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        const id = await AppointmentFormService.create(form);
        // Straight into the consultation of the appointment that was just booked
        navigation.replace('Consultation', { appointmentId: id });
      }
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [valid, saving, appointmentId, form, navigation]);

  const sheet = useMemo(() => {
    switch (picker) {
      case 'gender':
        return { title: 'Gender', options: lookups.genders, selected: form.gender };
      case 'source':
        return { title: 'How did you hear about us?', options: [{ value: '', label: 'None' }, ...lookups.sources], selected: form.source };
      case 'location':
        return { title: kind === 'branch' ? 'Branch' : 'Franchise', options: locations, selected: locationId };
      case 'doctor':
        return { title: 'Doctor', options: doctors, selected: form.doctorId };
      default:
        return null;
    }
  }, [picker, lookups, form.gender, form.source, kind, locations, locationId, doctors, form.doctorId]);

  const onPick = (value: string) => {
    switch (picker) {
      case 'gender':
        set('gender', value as Gender);
        break;
      case 'source':
        set('source', value);
        break;
      case 'location':
        setForm(prev => ({ ...prev, locationId: value, time: '', doctorId: '' }));
        break;
      case 'doctor':
        set('doctorId', value);
        break;
    }
  };

  const input = (extra?: TextInputProps) => ({ placeholderTextColor: colors.placeholder, style: styles.input, ...extra });
  const err = (e: string) => (submitted ? e : '');

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadError}>{loadError}</Text>
        <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retryBtn}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Mobile number */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Field label="Mobile no" required error={err(errors.phone)}>
              <View style={[styles.phoneRow, submitted && !!errors.phone && styles.inputError]}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  {...input({ placeholder: '10 digit mobile number', keyboardType: 'number-pad', maxLength: 10 })}
                  style={styles.phoneInput}
                  value={form.phone}
                  onChangeText={onPhone}
                />
              </View>
              <Text style={styles.hint}>
                {welcomeBack ? 'Welcome back: details filled in from the last visit.' : "A previous visitor's details load automatically."}
              </Text>
            </Field>
          </View>

          {/* 2. Personal information */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Personal information</Text>
            <Field label="Name" required error={err(errors.name)}>
              <TextInput {...input({ placeholder: 'Full name', autoCapitalize: 'words' })} value={form.name} onChangeText={t => set('name', t)} />
            </Field>
            <Field label="E-mail ID" error={err(errors.email)}>
              <TextInput
                {...input({ placeholder: 'name@example.com', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false })}
                value={form.email}
                onChangeText={t => set('email', t)}
              />
            </Field>
            <View style={styles.twoCols}>
              <View style={styles.col}>
                <Field label="Gender">
                  <Select value={lookups.genders.find(g => g.value === form.gender)?.label ?? ''} placeholder="Select" onPress={() => setPicker('gender')} />
                </Field>
              </View>
              <View style={styles.col}>
                <Field label="Age">
                  <TextInput {...input({ placeholder: 'Years', keyboardType: 'number-pad', maxLength: 3 })} value={form.age} onChangeText={t => set('age', t.replace(/\D/g, ''))} />
                </Field>
              </View>
            </View>
            <Field label="Address">
              <TextInput {...input({ placeholder: 'Address' })} value={form.address} onChangeText={t => set('address', t)} />
            </Field>
            <Field label="Pincode" error={err(errors.pincode)}>
              <TextInput {...input({ placeholder: '6 digits', keyboardType: 'number-pad', maxLength: 6 })} value={form.pincode} onChangeText={t => set('pincode', t.replace(/\D/g, ''))} />
            </Field>
            {lookups.sources.length > 0 ? (
              <Field label="How did you hear about us?">
                <Select value={lookups.sources.find(s => s.value === form.source)?.label ?? ''} placeholder="Select" onPress={() => setPicker('source')} />
              </Field>
            ) : null}
          </View>

          {/* 3. Appointment */}
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Appointment</Text>

            <Field label="Date" required>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
                {days.map(d => {
                  const key = dateKey(d);
                  const active = key === date;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setForm(prev => ({ ...prev, date: key, time: '', doctorId: '' }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.dayChip, active && styles.dayChipActive]}
                    >
                      <Text style={[styles.dayName, active && styles.dayTextActive]}>{DAY_NAMES[d.getDay()]}</Text>
                      <Text style={[styles.dayNum, active && styles.dayTextActive]}>{d.getDate()}</Text>
                      <Text style={[styles.dayMonth, active && styles.dayTextActive]}>{d.toLocaleDateString('en-IN', { month: 'short' })}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Field>

            {/* Branch / Franchise switch + location dropdown */}
            <Field label="Book at" required error={err(errors.location)}>
              <View style={styles.kindSwitch}>
                {lookups.kinds.map(k => {
                  const active = k.value === kind;
                  return (
                    <Pressable
                      key={k.value}
                      onPress={() => changeKind(k.value as LocationKind)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.kindItem, active && styles.kindItemActive]}
                    >
                      <Text style={[styles.kindText, active && styles.kindTextActive]}>{k.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Select value={locationLabel} placeholder={`Select ${kind}`} onPress={() => setPicker('location')} disabled={locations.length === 0} />
              {locations.length === 0 ? <Text style={styles.hint}>No {kind} is available for your role.</Text> : null}
            </Field>

            <Field label="Time" required error={err(errors.time)}>
              {!locationId ? (
                <View style={styles.disabledBox}>
                  <Text style={styles.disabledText}>Pick the {kind} first</Text>
                </View>
              ) : slotsLoading ? (
                <ActivityIndicator color={colors.primary} style={styles.slotsLoader} />
              ) : slotsError ? (
                <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.disabledBox}>
                  <Text style={styles.disabledText}>{slotsError} Tap to retry.</Text>
                </Pressable>
              ) : availability ? (
                <>
                  <View style={styles.periods}>
                    {availability.periods.map(p => {
                      const active = p.key === period;
                      return (
                        <Pressable key={p.key} onPress={() => setPeriod(p.key)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.period, active && styles.periodActive]}>
                          <Text style={[styles.periodTitle, active && styles.periodTitleActive]}>{p.label}</Text>
                          <Text style={styles.periodRange}>{p.range}</Text>
                          <Text style={[styles.periodFree, p.free === 0 && styles.periodFull]}>{p.free} free</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.chips}>
                    {(activePeriod?.slots ?? []).map(s => {
                      const disabled = s.state !== 'free' || (!!form.doctorId && !s.doctors.some(d => d.value === form.doctorId));
                      const active = s.time === form.time;
                      return (
                        <Pressable
                          key={s.time}
                          disabled={disabled}
                          onPress={() => setForm(prev => ({ ...prev, time: s.time, doctorId: s.doctors.length === 1 ? s.doctors[0].value : prev.doctorId }))}
                          accessibilityRole="button"
                          accessibilityLabel={`${formatTime(s.time)} ${STATE_LABEL[s.state]}`}
                          accessibilityState={{ selected: active, disabled }}
                          style={[styles.slot, active && styles.chipActive, disabled && styles.slotOff]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive, disabled && styles.slotOffText]}>{formatTime(s.time)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {availability.notice ? <Text style={styles.hint}>{availability.notice}</Text> : null}
                  <Text style={styles.hint}>Each visit takes {availability.slotMinutes} minutes. Greyed slots are booked, passed or have no doctor free.</Text>
                </>
              ) : null}
            </Field>

            <Field label="Doctor" required error={err(errors.doctor)}>
              <Select
                value={doctorLabel}
                placeholder={availability ? 'Select doctor' : `Pick date and ${kind} first`}
                onPress={() => setPicker('doctor')}
                disabled={!availability || doctors.length === 0}
              />
            </Field>

            <Field label="Notes">
              <TextInput
                {...input({ placeholder: 'Anything the doctor should know', multiline: true, textAlignVertical: 'top' })}
                style={[styles.input, styles.multiline]}
                value={form.notes}
                onChangeText={t => set('notes', t)}
              />
            </Field>
          </View>
        </ScrollView>

        <View style={[styles.saveBar, cardShadow(colors, isDark, true), { paddingBottom: insets.bottom + 12 }]}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={save}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={appointmentId ? 'Save changes' : 'Create and start consultation'}
            style={({ pressed }) => [styles.saveBtn, (pressed || saving) && styles.pressed]}
          >
            {saving ? <ActivityIndicator color={colors.buttonText} /> : <Text style={styles.saveText}>{appointmentId ? 'Save changes' : 'Create & start consultation'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {sheet && picker ? <PickerSheet visible title={sheet.title} options={sheet.options} selected={sheet.selected} onSelect={onPick} onClose={() => setPicker(null)} /> : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    loadError: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retryBtn: { marginTop: 12, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    content: { padding: 16, gap: 14, paddingBottom: 24 },
    card: { borderRadius: 20, padding: 16, gap: 16, backgroundColor: c.card, borderWidth: isDark ? StyleSheet.hairlineWidth : 0, borderColor: c.border },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.text },
    hint: { fontSize: 12, color: c.textSecondary },
    input: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 13 : 10, fontSize: 15, color: c.text, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    inputError: { borderColor: c.error },
    multiline: { minHeight: 84 },
    select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    selectOff: { opacity: 0.55 },
    selectText: { flex: 1, fontSize: 15, color: c.text },
    phoneRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: 14, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    prefix: { paddingHorizontal: 14, fontSize: 15, fontWeight: '700', color: c.text, borderRightWidth: 1, borderRightColor: c.inputBorder },
    phoneInput: { flex: 1, paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 13 : 10, fontSize: 15, color: c.text },
    twoCols: { flexDirection: 'row', gap: 12 },
    col: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    chipTextActive: { color: c.buttonText },
    kindSwitch: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 16, backgroundColor: c.mutedChip },
    kindItem: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    kindItemActive: { backgroundColor: c.primary },
    kindText: { fontSize: 14, fontWeight: '800', color: c.textSecondary },
    kindTextActive: { color: c.buttonText },
    daysRow: { gap: 8 },
    dayChip: { width: 58, paddingVertical: 10, borderRadius: 16, alignItems: 'center', gap: 2, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    dayChipActive: { backgroundColor: c.primary, borderColor: c.primary },
    dayName: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    dayNum: { fontSize: 18, fontWeight: '800', color: c.text },
    dayMonth: { fontSize: 11, color: c.textSecondary },
    dayTextActive: { color: c.buttonText },
    periods: { flexDirection: 'row', gap: 8 },
    period: { flex: 1, padding: 10, gap: 2, borderRadius: 16, backgroundColor: c.inputBackground, borderWidth: 1.5, borderColor: c.inputBorder },
    periodActive: { borderColor: c.brandGreen, backgroundColor: c.successSoft },
    periodTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    periodTitleActive: { color: c.successText },
    periodRange: { fontSize: 11, color: c.textSecondary },
    periodFree: { fontSize: 12, fontWeight: '800', color: c.successText, marginTop: 2 },
    periodFull: { color: c.textSecondary },
    slot: { minWidth: 100, paddingHorizontal: 14, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    slotOff: { opacity: 0.45 },
    slotOffText: { textDecorationLine: 'line-through' },
    slotsLoader: { paddingVertical: 24 },
    disabledBox: { minHeight: 48, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: c.mutedChip },
    disabledText: { fontSize: 14, color: c.textSecondary },
    saveBar: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: c.card },
    cancelBtn: { paddingHorizontal: 20, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip },
    cancelText: { fontSize: 15, fontWeight: '800', color: c.textSecondary },
    saveBtn: { flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    saveText: { fontSize: 16, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  });

export default memo(AddAppointmentScreen);
