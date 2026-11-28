import React, { memo, ReactNode, useCallback, useMemo, useState } from 'react';
import {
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

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { cardShadow } from '../../../shared/ui/tint';
import {
  LEAD_BRANCHES,
  LEAD_SERVICES,
  LEAD_SOURCES,
  LEAD_STATUS_LABELS,
  LEAD_TELECALLERS,
  LeadBelongsTo,
  LeadGender,
  LeadStatus,
} from '../model/leads.types';
import { addLead } from '../model/leadsStore';
import { FemaleIcon, MaleIcon, OtherGenderIcon } from './components/leadIcons';

const STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];
const ADDRESS_MAX = 200;

/** One-of-many picker shown as wrapping chips (same look and feel on iOS and Android) */
const Chips = <T extends string>({
  options,
  value,
  onChange,
  label,
  styles,
}: {
  options: readonly T[];
  value: T | '';
  onChange: (v: T) => void;
  label?: (v: T) => string;
  styles: ReturnType<typeof makeStyles>;
}) => (
  <View style={styles.chips}>
    {options.map(o => {
      const active = o === value;
      return (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          style={[styles.chip, active && styles.chipActive]}
        >
          <Text style={[styles.chipText, active && styles.chipTextActive]}>{label ? label(o) : o}</Text>
        </Pressable>
      );
    })}
  </View>
);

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
 * Add lead: a short, scrollable form. Required: phone (10 digits) and gender.
 * Save sits in a bar at the bottom, above the keyboard. Saves into the leads store (mock for now).
 */
const AddLeadScreen = ({ navigation }: ScreenProps<'AddLead'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const headerHeight = useHeaderHeight();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pincode, setPincode] = useState('');
  const [source, setSource] = useState<string>('');
  const [gender, setGender] = useState<LeadGender | ''>('');
  const [service, setService] = useState<string>('');
  const [status, setStatus] = useState<LeadStatus>('new');
  const [belongsTo, setBelongsTo] = useState<LeadBelongsTo>('branch');
  const [branch, setBranch] = useState<string>(LEAD_BRANCHES[0]);
  const [telecaller, setTelecaller] = useState<string>(LEAD_TELECALLERS[0]);
  const [address, setAddress] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(
    () => ({
      phone: /^\d{10}$/.test(phone) ? '' : 'Enter a 10-digit phone number',
      gender: gender ? '' : 'Choose a gender',
      pincode: !pincode || /^\d{6}$/.test(pincode) ? '' : 'Pin code must be 6 digits',
    }),
    [phone, gender, pincode],
  );
  const valid = !errors.phone && !errors.gender && !errors.pincode;

  const save = useCallback(() => {
    setSubmitted(true);
    if (!valid || !gender) {
      return;
    }
    addLead({
      name: name.trim() || 'Unnamed lead',
      phone,
      pincode: pincode || undefined,
      source: source || 'Other',
      gender,
      serviceCategory: service || 'Other',
      status,
      belongsTo,
      branch,
      telecaller,
      address: address.trim() || undefined,
      reason: reason.trim() || undefined,
    });
    AppAlert.show('Lead added', `${name.trim() || phone} is now in your leads.`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  }, [valid, gender, name, phone, pincode, source, service, status, belongsTo, branch, telecaller, address, reason, navigation]);

  const input = (extra?: TextInputProps) => ({
    placeholderTextColor: colors.placeholder,
    style: styles.input,
    ...extra,
  });

  const genderOptions: { key: LeadGender; label: string; Icon: typeof MaleIcon }[] = [
    { key: 'male', label: 'Male', Icon: MaleIcon },
    { key: 'female', label: 'Female', Icon: FemaleIcon },
    { key: 'other', label: 'Other', Icon: OtherGenderIcon },
  ];

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Lead information</Text>

            <Field label="Name" styles={styles}>
              <TextInput
                {...input({ placeholder: 'Enter lead name', autoCapitalize: 'words', textContentType: 'name' })}
                value={name}
                onChangeText={setName}
              />
            </Field>

            <Field label="Phone no" required error={submitted ? errors.phone : ''} styles={styles}>
              <View style={[styles.phoneRow, submitted && !!errors.phone && styles.inputError]}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  {...input({
                    placeholder: 'Enter phone number',
                    keyboardType: 'number-pad',
                    maxLength: 10,
                    textContentType: 'telephoneNumber',
                  })}
                  style={styles.phoneInput}
                  value={phone}
                  onChangeText={t => setPhone(t.replace(/\D/g, ''))}
                />
              </View>
            </Field>

            <Field label="Pin code" error={submitted ? errors.pincode : ''} styles={styles}>
              <TextInput
                {...input({ placeholder: 'Enter 6-digit pin code', keyboardType: 'number-pad', maxLength: 6 })}
                value={pincode}
                onChangeText={t => setPincode(t.replace(/\D/g, ''))}
              />
            </Field>

            <Field label="Gender" required error={submitted ? errors.gender : ''} styles={styles}>
              <View style={styles.segment}>
                {genderOptions.map(({ key, label, Icon }) => {
                  const active = gender === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setGender(key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.segmentItem, active && styles.segmentItemActive]}
                    >
                      <Icon color={active ? colors.buttonText : colors.textSecondary} size={16} />
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>

            <Field label="Source" styles={styles}>
              <Chips options={LEAD_SOURCES} value={source as (typeof LEAD_SOURCES)[number] | ''} onChange={setSource} styles={styles} />
            </Field>

            <Field label="Service category" styles={styles}>
              <Chips options={LEAD_SERVICES} value={service as (typeof LEAD_SERVICES)[number] | ''} onChange={setService} styles={styles} />
            </Field>

            <Field label="Status" required styles={styles}>
              <Chips options={STATUSES} value={status} onChange={setStatus} label={s => LEAD_STATUS_LABELS[s]} styles={styles} />
            </Field>
          </View>

          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>Assignment</Text>

            <Field label="Belongs to" styles={styles}>
              <View style={styles.segment}>
                {(['branch', 'franchise'] as const).map(b => {
                  const active = belongsTo === b;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => setBelongsTo(b)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.segmentItem, active && styles.segmentItemActive]}
                    >
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {b === 'branch' ? 'Branch' : 'Franchise'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>

            <Field label="Branch" styles={styles}>
              <Chips options={LEAD_BRANCHES} value={branch as (typeof LEAD_BRANCHES)[number]} onChange={setBranch} styles={styles} />
            </Field>

            <Field label="Assign telecaller" styles={styles}>
              <Chips options={LEAD_TELECALLERS} value={telecaller as (typeof LEAD_TELECALLERS)[number]} onChange={setTelecaller} styles={styles} />
            </Field>
          </View>

          <View style={[styles.card, cardShadow(colors, isDark, false)]}>
            <Text style={styles.cardTitle}>More details</Text>

            <Field label="Address" styles={styles}>
              <TextInput
                {...input({ placeholder: 'Enter complete address', multiline: true, maxLength: ADDRESS_MAX, textAlignVertical: 'top' })}
                style={[styles.input, styles.multiline]}
                value={address}
                onChangeText={setAddress}
              />
              <Text style={styles.counter}>
                {address.length}/{ADDRESS_MAX}
              </Text>
            </Field>

            <Field label="Reason" styles={styles}>
              <TextInput
                {...input({ placeholder: 'Why is the customer interested?', multiline: true, textAlignVertical: 'top' })}
                style={[styles.input, styles.multiline]}
                value={reason}
                onChangeText={setReason}
              />
            </Field>
          </View>
        </ScrollView>

        <View style={[styles.saveBar, cardShadow(colors, isDark, true)]}>
          <Pressable
            onPress={save}
            accessibilityRole="button"
            accessibilityLabel="Save lead"
            style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
          >
            <Text style={styles.saveText}>Save lead</Text>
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
    multiline: { minHeight: 92 },
    counter: { alignSelf: 'flex-end', fontSize: 12, color: c.textSecondary },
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
    segment: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: 16,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    segmentItem: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    segmentItemActive: { backgroundColor: c.primary },
    segmentText: { fontSize: 14, fontWeight: '700', color: c.textSecondary },
    segmentTextActive: { color: c.buttonText },
    saveBar: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: Platform.OS === 'ios' ? 28 : 12,
      backgroundColor: c.card,
    },
    saveBtn: {
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
    },
    saveText: { fontSize: 16, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  });

export default memo(AddLeadScreen);
