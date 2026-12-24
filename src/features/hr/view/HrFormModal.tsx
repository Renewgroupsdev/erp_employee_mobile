import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { DatePickerSheet, dmyToIso, isoToDmy } from '../../../shared/ui/DatePickerSheet';
import { Field, PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { Employee, FormField, FormSchema } from '../model/hr';

interface Props {
  visible: boolean;
  title: string;
  /** GET hr/<resource>/form: the fields come from the server */
  loadForm: (signal: AbortSignal) => Promise<FormSchema>;
  /** POST hr/<resource> with the typed values (the api layer converts keys to snake_case) */
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
  /** Employees from GET hr/employees: used to pick the person for an employee_id field */
  employees?: readonly Employee[];
}

type Values = Record<string, string>;

const isEmployeeField = (f: FormField) => f.key === 'employee_id' || f.key === 'employeeId';

/**
 * Create form built from a server form schema (text, textarea, number, email, phone, select, date, switch).
 * Nothing is pre-filled: the user types every value.
 */
const HrFormModal = ({ visible, title, loadForm, onSubmit, onClose, employees }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pick, setPick] = useState<FormField | null>(null);
  const [dateFor, setDateFor] = useState<FormField | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setValues({});
    setErrors({});
    setSubmitError(null);
    loadForm(controller.signal)
      .then(res => {
        if (!controller.signal.aborted) {
          setSchema(res);
        }
      })
      .catch(e => {
        if (!controller.signal.aborted) {
          setLoadError(e instanceof Error ? e.message : 'Could not load the form.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, attempt]);

  const set = useCallback((key: string, v: string) => {
    setValues(prev => ({ ...prev, [key]: v }));
    setErrors(prev => (prev[key] ? { ...prev, [key]: '' } : prev));
  }, []);

  const submit = useCallback(async () => {
    const fields = schema?.fields ?? [];
    const next: Record<string, string> = {};
    const body: Record<string, unknown> = {};
    fields.forEach(f => {
      const raw = (values[f.key] ?? '').trim();
      if (!raw && f.type !== 'switch') {
        if (f.required) {
          next[f.key] = `${f.label} is required.`;
        }
        return;
      }
      if (f.type === 'number') {
        const n = Number(raw);
        if (Number.isNaN(n)) {
          next[f.key] = `${f.label} must be a number.`;
          return;
        }
        body[f.key] = n;
      } else if (f.type === 'switch') {
        body[f.key] = raw === 'true';
      } else {
        body[f.key] = raw;
      }
    });
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit(body);
      onClose();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }, [schema, values, onSubmit, onClose]);

  const optionsOf = (f: FormField): PickerOption[] =>
    isEmployeeField(f) && employees?.length
      ? employees.map(e => ({ value: String(e.id), label: `${e.name} (${e.code})` }))
      : (f.options ?? []).map(o => ({ value: String(o.value), label: o.label }));

  const labelOf = (f: FormField) => optionsOf(f).find(o => o.value === values[f.key])?.label ?? '';

  const renderField = (f: FormField) => {
    const v = values[f.key] ?? '';
    const asPicker = f.type === 'select' || (isEmployeeField(f) && !!employees?.length);
    let control: React.ReactNode;
    if (asPicker) {
      control = (
        <Pressable onPress={() => setPick(f)} style={styles.input} accessibilityRole="button">
          <Text style={[styles.inputText, !v && { color: colors.placeholder }]}>{labelOf(f) || f.placeholder || 'Select'}</Text>
        </Pressable>
      );
    } else if (f.type === 'date') {
      control = (
        <Pressable onPress={() => setDateFor(f)} style={styles.input} accessibilityRole="button">
          <Text style={[styles.inputText, !v && { color: colors.placeholder }]}>{isoToDmy(v) || f.placeholder || 'Select date'}</Text>
        </Pressable>
      );
    } else if (f.type === 'switch') {
      control = <Switch value={v === 'true'} onValueChange={on => set(f.key, String(on))} />;
    } else {
      control = (
        <TextInput
          value={v}
          onChangeText={t => set(f.key, t)}
          placeholder={f.placeholder || ''}
          placeholderTextColor={colors.placeholder}
          style={[styles.input, styles.inputText, f.type === 'textarea' && styles.textarea]}
          multiline={f.type === 'textarea'}
          keyboardType={f.type === 'number' ? 'numeric' : f.type === 'email' ? 'email-address' : f.type === 'phone' ? 'phone-pad' : 'default'}
          autoCapitalize={f.type === 'email' ? 'none' : 'sentences'}
          autoCorrect={false}
        />
      );
    }
    return (
      <Field key={f.key} label={f.label} required={f.required} error={errors[f.key]}>
        {control}
      </Field>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={styles.pad} />
          ) : loadError ? (
            <View style={styles.pad}>
              <Text style={styles.error}>{loadError}</Text>
              <Pressable onPress={() => setAttempt(a => a + 1)} style={[styles.btn, styles.btnSoft]} accessibilityRole="button"><Text style={styles.btnSoftText}>Retry</Text></Pressable>
            </View>
          ) : (
            <>
              <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                {(schema?.fields ?? []).map(renderField)}
                {submitError ? <Text style={styles.error}>{submitError}</Text> : null}
              </ScrollView>
              <View style={styles.footer}>
                <Pressable onPress={onClose} style={[styles.btn, styles.btnSoft]} accessibilityRole="button"><Text style={styles.btnSoftText}>Cancel</Text></Pressable>
                <Pressable onPress={submit} disabled={saving} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">
                  {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.btnPrimaryText}>Submit</Text>}
                </Pressable>
              </View>
            </>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
      <PickerSheet
        visible={!!pick}
        title={pick?.label ?? ''}
        options={pick ? optionsOf(pick) : []}
        selected={pick ? values[pick.key] ?? '' : ''}
        onSelect={v => pick && set(pick.key, v)}
        onClose={() => setPick(null)}
      />
      <DatePickerSheet
        visible={!!dateFor}
        title={dateFor?.label ?? 'Select date'}
        value={dateFor ? isoToDmy(values[dateFor.key] ?? '') : ''}
        onSelect={v => dateFor && set(dateFor.key, dmyToIso(v))}
        onClose={() => setDateFor(null)}
      />
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: c.overlay },
    sheet: { backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '85%' },
    title: { fontSize: 16, fontWeight: '800', color: c.text, paddingHorizontal: 20, paddingVertical: 14 },
    body: { paddingHorizontal: 20, paddingBottom: 12, gap: 14 },
    pad: { padding: 24, gap: 12 },
    input: { minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: c.surface },
    inputText: { fontSize: 14, color: c.text },
    textarea: { minHeight: 80, paddingVertical: 10, textAlignVertical: 'top' },
    error: { fontSize: 12, color: c.error },
    footer: { flexDirection: 'row', gap: 10, padding: 16 },
    btn: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    btnSoft: { backgroundColor: c.primarySoft },
    btnSoftText: { fontSize: 14, fontWeight: '800', color: c.primarySoftText },
    btnPrimary: { backgroundColor: c.primary },
    btnPrimaryText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
  });

export default memo(HrFormModal);
