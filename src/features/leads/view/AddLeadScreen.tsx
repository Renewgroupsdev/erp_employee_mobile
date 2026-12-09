import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { cardShadow } from '../../../shared/ui/tint';
import {
  LEAD_STATUS_LABELS,
  LeadBelongsTo,
  LeadForm,
  LeadGender,
  LeadOptions,
  LeadStatus,
} from '../model/leads.types';
import { LeadsService } from '../service/leadsService';
import {
  ChevronDownIcon,
  FemaleIcon,
  MaleIcon,
  OtherGenderIcon,
  SaveIcon,
} from './components/leadIcons';
import { Field, PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';

const ADDRESS_MAX = 200;
const STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];

const EMPTY_FORM: LeadForm = {
  name: '',
  phone: '',
  pincode: '',
  source: '',
  gender: '',
  serviceCategory: '',
  status: 'new',
  belongsTo: 'branch',
  branch: '',
  telecaller: '',
  address: '',
  reason: '',
};

const NO_OPTIONS: LeadOptions = { sources: [], services: [], branches: [], telecallers: [] };

type PickerKey = 'source' | 'serviceCategory' | 'status' | 'branch' | 'telecaller';

interface SelectProps {
  value: string;
  placeholder: string;
  onPress: () => void;
}

/** Dropdown look: shows the value, opens a bottom sheet */
const Select = memo(({ value, placeholder, onPress }: SelectProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.select}>
      <Text style={[styles.selectText, !value && { color: colors.placeholder }]} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <ChevronDownIcon color={colors.textSecondary} size={16} />
    </Pressable>
  );
});

/**
 * Add / Edit lead. Pass `leadId` to edit. Saves through LeadsService (real API).
 * Dropdowns are bottom sheets, so iOS and Android behave the same.
 */
const AddLeadScreen = ({ route, navigation }: ScreenProps<'AddLead'>) => {
  const leadId = route.params?.leadId;
  const readOnly = route.params?.readOnly === true;
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [form, setForm] = useState<LeadForm>(EMPTY_FORM);
  const [options, setOptions] = useState<LeadOptions>(NO_OPTIONS);
  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const set = useCallback(<K extends keyof LeadForm>(key: K, value: LeadForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: readOnly ? 'Lead Details' : leadId ? 'Edit Lead' : 'Add Lead' });
  }, [navigation, leadId, readOnly]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const [opts, lead] = await Promise.all([
          LeadsService.options(ctrl.signal),
          leadId ? LeadsService.get(leadId, ctrl.signal) : Promise.resolve(null),
        ]);
        if (ctrl.signal.aborted) {
          return;
        }
        setOptions(opts);
        if (lead) {
          setForm({
            name: lead.name,
            phone: lead.phone,
            pincode: lead.pincode ?? '',
            source: lead.source,
            gender: lead.gender ?? '',
            serviceCategory: lead.serviceCategory,
            status: lead.status,
            belongsTo: lead.belongsTo,
            branch: lead.branch,
            telecaller: lead.telecaller,
            address: lead.address ?? '',
            reason: lead.reason ?? '',
          });
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setLoadError(e instanceof Error ? e.message : 'Could not load the form.');
        }
      } finally {
        if (!ctrl.signal.aborted) {
          setLoading(false);
        }
      }
    })();
    return () => ctrl.abort();
  }, [leadId, attempt]);

  const errors = useMemo(
    () => ({
      phone: /^\d{10}$/.test(form.phone) ? '' : 'Enter a 10-digit phone number',
      gender: form.gender ? '' : 'Choose a gender',
      pincode: !form.pincode || /^\d{6}$/.test(form.pincode) ? '' : 'Pin code must be 6 digits',
    }),
    [form.phone, form.gender, form.pincode],
  );
  const valid = !errors.phone && !errors.gender && !errors.pincode;

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      if (leadId) {
        await LeadsService.update(leadId, form);
      } else {
        await LeadsService.create(form);
      }
      AppAlert.show(
        leadId ? 'Lead updated' : 'Lead added',
        `${form.name.trim() || form.phone} saved.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [valid, saving, leadId, form, navigation]);

  const sheet = useMemo(() => {
    const list = (v: readonly string[], none?: string): PickerOption[] => [
      ...(none ? [{ value: '', label: none }] : []),
      ...v.map(x => ({ value: x, label: x })),
    ];
    switch (picker) {
      case 'source':
        return { title: 'Source', options: list(options.sources, 'None'), selected: form.source };
      case 'serviceCategory':
        return {
          title: 'Service Category Type',
          options: list(options.services, 'None'),
          selected: form.serviceCategory,
        };
      case 'status':
        return {
          title: 'Status',
          options: STATUSES.map(s => ({ value: s, label: LEAD_STATUS_LABELS[s] })),
          selected: form.status,
        };
      case 'branch':
        return { title: 'Branch', options: list(options.branches), selected: form.branch };
      case 'telecaller':
        return {
          title: 'Assign Telecaller',
          options: list(options.telecallers, 'Unassigned'),
          selected: form.telecaller,
        };
      default:
        return null;
    }
  }, [picker, options, form]);

  const input = (extra?: TextInputProps) => ({
    placeholderTextColor: colors.placeholder,
    style: styles.input,
    ...extra,
  });

  const genders: { key: LeadGender; label: string; Icon: typeof MaleIcon }[] = [
    { key: 'male', label: 'Male', Icon: MaleIcon },
    { key: 'female', label: 'Female', Icon: FemaleIcon },
    { key: 'other', label: 'Other', Icon: OtherGenderIcon },
  ];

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
        <Text style={{ color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 }}>{loadError}</Text>
        <Pressable
          onPress={() => setAttempt(n => n + 1)}
          accessibilityRole="button"
          style={{ marginTop: 12, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: colors.primary }}
        >
          <Text style={{ color: colors.buttonText, fontWeight: '800' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <View
            pointerEvents={readOnly ? 'none' : 'auto'}
            style={[styles.card, cardShadow(colors, isDark, false)]}
          >
            <Text style={styles.cardTitle}>Lead Information</Text>

            <Field label="Name">
              <TextInput
                {...input({
                  placeholder: 'Enter lead name',
                  autoCapitalize: 'words',
                  textContentType: 'name',
                })}
                value={form.name}
                onChangeText={t => set('name', t)}
              />
            </Field>

            <Field label="Phone No" required error={submitted ? errors.phone : ''}>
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
                  value={form.phone}
                  onChangeText={t => set('phone', t.replace(/\D/g, ''))}
                />
              </View>
            </Field>

            <Field label="Pin Code" error={submitted ? errors.pincode : ''}>
              <TextInput
                {...input({
                  placeholder: 'Enter 6-digit pincode',
                  keyboardType: 'number-pad',
                  maxLength: 6,
                })}
                value={form.pincode}
                onChangeText={t => set('pincode', t.replace(/\D/g, ''))}
              />
            </Field>

            <Field label="Source">
              <Select value={form.source} placeholder="None" onPress={() => setPicker('source')} />
            </Field>

            <Field label="Gender" required error={submitted ? errors.gender : ''}>
              <View style={styles.segment}>
                {genders.map(({ key, label, Icon }) => {
                  const active = form.gender === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => set('gender', key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.segmentItem, active && styles.segmentItemActive]}
                    >
                      <Icon color={active ? colors.buttonText : colors.textSecondary} size={16} />
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>

            <Field label="Service Category Type">
              <Select
                value={form.serviceCategory}
                placeholder="None"
                onPress={() => setPicker('serviceCategory')}
              />
            </Field>

            <Field label="Status" required>
              <Select
                value={LEAD_STATUS_LABELS[form.status]}
                placeholder="Select status"
                onPress={() => setPicker('status')}
              />
            </Field>

            <Field label="Belongs To">
              <View style={styles.segment}>
                {(['branch', 'franchise'] as LeadBelongsTo[]).map(b => {
                  const active = form.belongsTo === b;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => set('belongsTo', b)}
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

            <Field label="Branch">
              <Select
                value={form.branch}
                placeholder="Select Branch"
                onPress={() => setPicker('branch')}
              />
            </Field>

            <Field label="Assign Telecaller">
              <Select
                value={form.telecaller}
                placeholder="Unassigned"
                onPress={() => setPicker('telecaller')}
              />
            </Field>

            <Field label="Address">
              <TextInput
                {...input({
                  placeholder: 'Enter complete address',
                  multiline: true,
                  maxLength: ADDRESS_MAX,
                  textAlignVertical: 'top',
                })}
                style={[styles.input, styles.multiline]}
                value={form.address}
                onChangeText={t => set('address', t)}
              />
              <Text style={styles.counter}>
                {form.address.length}/{ADDRESS_MAX}
              </Text>
            </Field>

            <Field label="Reason">
              <TextInput
                {...input({
                  placeholder: 'Reason for enquiry',
                  multiline: true,
                  textAlignVertical: 'top',
                })}
                style={[styles.input, styles.multiline]}
                value={form.reason}
                onChangeText={t => set('reason', t)}
              />
            </Field>
          </View>
        </ScrollView>

        {readOnly ? null : (
        <View style={styles.footer}>
          <Pressable
            onPress={save}
            disabled={saving}
            accessibilityRole="button"
            style={({ pressed }) => [styles.saveBtn, (pressed || saving) && styles.pressed]}
          >
            {saving ? (
              <ActivityIndicator color={colors.buttonText} />
            ) : (
              <>
                <SaveIcon color={colors.buttonText} size={18} />
                <Text style={styles.saveText}>{leadId ? 'Update Lead' : 'Save Lead'}</Text>
              </>
            )}
          </Pressable>
        </View>
        )}
      </KeyboardAvoidingView>

      {sheet && picker ? (
        <PickerSheet
          visible
          title={sheet.title}
          options={sheet.options}
          selected={sheet.selected}
          onSelect={value => set(picker, value as never)}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    content: { padding: 16, paddingBottom: 24 },
    card: {
      borderRadius: 20,
      padding: 16,
      gap: 14,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.primary },
    input: {
      minHeight: 46,
      paddingHorizontal: 12,
      borderRadius: 12,
      fontSize: 14.5,
      color: c.text,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    inputError: { borderColor: c.error },
    multiline: { minHeight: 84, paddingTop: 12 },
    counter: { alignSelf: 'flex-end', fontSize: 11, color: c.textSecondary },
    phoneRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 46,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    prefix: {
      fontSize: 14.5,
      fontWeight: '700',
      color: c.text,
      paddingRight: 10,
      marginRight: 10,
      borderRightWidth: 1,
      borderRightColor: c.border,
    },
    phoneInput: { flex: 1, fontSize: 14.5, color: c.text, paddingVertical: 0 },
    select: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      minHeight: 46,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    selectText: { flex: 1, fontSize: 14.5, color: c.text },
    segment: { flexDirection: 'row', gap: 8, padding: 4, borderRadius: 14, backgroundColor: c.mutedChip },
    segmentItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 40,
      borderRadius: 11,
    },
    segmentItemActive: { backgroundColor: c.primary },
    segmentText: { fontSize: 13.5, fontWeight: '700', color: c.textSecondary },
    segmentTextActive: { color: c.buttonText },
    footer: {
      padding: 16,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      backgroundColor: c.surface,
    },
    saveBtn: {
      height: 50,
      borderRadius: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: c.primary,
    },
    saveText: { fontSize: 15, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.8 },
  });

export default memo(AddLeadScreen);
