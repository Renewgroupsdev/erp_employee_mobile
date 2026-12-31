import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CloseIcon } from '../../../shared/icons/Icons';
import { DatePickerSheet, dmyToIso, isoToDmy } from '../../../shared/ui/DatePickerSheet';
import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { ChevronDownIcon } from '../../leads/view/components/leadIcons';
import { Employee, FormFieldOption } from '../model/hr';
import { TASK_STATUSES } from '../model/tasks';
import { HrService } from '../service/hrService';

const RESULTS = ['Pending', 'Achieved', 'Not achieved'];
const DATE_LABEL = { planned_start: 'Planned start', due_date: 'Due date', completed_on: 'Completed on' };
type DateKey = keyof typeof DATE_LABEL;
type PickKey = 'employee_id' | 'branch' | 'task_type' | 'status' | 'result_status';

const isoIn = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};

/** Planned start = today, due in 3 days */
const startValues = (): Record<string, string> => ({ status: 'Not started', result_status: 'Pending', planned_start: isoIn(0), due_date: isoIn(3) });

const toOptions = (list: readonly string[]) => list.map(v => ({ value: v, label: v }));

interface Props {
  visible: boolean;
  employees: readonly Employee[];
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

/** "Log task" form: same fields and order as the web screen, one column. Task types come from GET hr/tasks/form, typed by hand when it has none. */
const TaskFormModal = ({ visible, employees, onSubmit, onClose }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [values, setValues] = useState<Record<string, string>>(startValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [types, setTypes] = useState<FormFieldOption[]>([]);
  const [pick, setPick] = useState<PickKey | null>(null);
  const [dateFor, setDateFor] = useState<DateKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    setValues(startValues());
    setErrors({});
    setFailed('');
    const controller = new AbortController();
    HrService.taskForm(controller.signal)
      .then(f => setTypes(f.fields?.find(x => x.key === 'task_type' || x.key === 'taskType')?.options ?? []))
      .catch(() => setTypes([]));
    return () => controller.abort();
  }, [visible]);

  const set = useCallback((key: string, v: string) => {
    setValues(prev => ({ ...prev, [key]: v }));
    setErrors(prev => ({ ...prev, [key]: '' }));
  }, []);

  // Only one employee visible (a staff member logging their own task): pick and lock it
  const only = employees.length === 1 ? employees[0] : undefined;
  const emp = only ?? employees.find(e => String(e.id) === values.employee_id);
  const branch = values.branch || emp?.branch || '';

  const save = async () => {
    const next: Record<string, string> = {};
    if (!emp) { next.employee_id = 'Select an employee.'; }
    if (!values.title?.trim()) { next.title = 'Enter the task.'; }
    if (!values.due_date) { next.due_date = 'Select the due date.'; }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }
    setSaving(true);
    setFailed('');
    try {
      const body = { ...values, employee_id: emp ? String(emp.id) : '', branch };
      await onSubmit(Object.fromEntries(Object.entries(body).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)));
      onClose();
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const icon = (name: string) => {
    const Icon = ICON_REGISTRY[name];
    return <Icon color={colors.textSecondary} size={16} />;
  };

  const select = (key: PickKey, name: string, text: string, placeholder: string, locked?: boolean) => (
    <Pressable onPress={() => setPick(key)} disabled={locked} style={[styles.input, locked && styles.locked]} accessibilityRole="button" accessibilityState={{ disabled: locked }}>
      {icon(name)}
      <Text style={[styles.inputText, styles.flex, !text && { color: colors.placeholder }]} numberOfLines={1}>{text || placeholder}</Text>
      <ChevronDownIcon color={colors.textSecondary} size={14} />
    </Pressable>
  );

  const input = (key: string, name: string, placeholder: string) => (
    <View style={styles.input}>
      {icon(name)}
      <TextInput value={values[key] ?? ''} onChangeText={v => set(key, v)} placeholder={placeholder} placeholderTextColor={colors.placeholder} style={[styles.inputText, styles.flex, styles.textInput]} />
    </View>
  );

  const date = (key: DateKey, required?: boolean) => (
    <Field label={DATE_LABEL[key]} required={required} error={errors[key]}>
      <Pressable onPress={() => setDateFor(key)} style={styles.input} accessibilityRole="button">
        {icon('calendar')}
        <Text style={[styles.inputText, !values[key] && { color: colors.placeholder }]}>{isoToDmy(values[key] ?? '') || 'dd-mm-yyyy'}</Text>
      </Pressable>
    </Field>
  );

  const pickTitle: Record<PickKey, string> = { employee_id: 'Employee', branch: 'Branch / Location', task_type: 'Task type', status: 'Status', result_status: 'Result status' };
  const pickOptions: Record<PickKey, FormFieldOption[]> = {
    employee_id: employees.map(e => ({ value: String(e.id), label: `${e.code} · ${e.name} - ${e.designation}` })),
    branch: toOptions(Array.from(new Set(employees.map(e => e.branch).filter(Boolean))).sort()),
    task_type: types,
    status: toOptions(TASK_STATUSES),
    result_status: toOptions(RESULTS),
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.head}>
          <View style={styles.headIcon}><ICON_REGISTRY.check color={colors.onPrimary} size={18} /></View>
          <View style={styles.flex}>
            <Text style={styles.headTitle}>Log task</Text>
            {emp ? <Text style={styles.headSub} numberOfLines={1}>{emp.name} · {emp.designation}</Text> : null}
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
            <CloseIcon color={colors.textSecondary} size={22} />
          </Pressable>
        </View>

        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Field label="Employee" required error={errors.employee_id}>
              {select('employee_id', 'user', emp ? `${emp.code} · ${emp.name} - ${emp.designation}` : '', 'Select employee', !!only)}
            </Field>
            <Field label="Branch / Location">{select('branch', 'building', branch, 'Select branch')}</Field>
            <Field label="Department">
              <View style={[styles.input, styles.locked]}>
                {icon('grid')}
                <Text style={[styles.inputText, !emp?.department && { color: colors.placeholder }]}>{emp?.department || 'From employee'}</Text>
              </View>
            </Field>
            <Field label="Task type">
              {types.length ? select('task_type', 'box', types.find(o => o.value === values.task_type)?.label ?? '', 'Select type') : input('task_type', 'box', 'e.g. On-page SEO')}
            </Field>
            <Field label="Status">{select('status', 'clock', values.status, 'Select status')}</Field>
            <Field label="Task" required error={errors.title}>{input('title', 'edit', 'e.g. Optimise service page meta tags for hair transplant Chennai')}</Field>
            {date('planned_start')}
            {date('due_date', true)}
            {date('completed_on')}
            <Field label="Result status">{select('result_status', 'target', values.result_status, 'Select result')}</Field>
            <Field label="Result / metric">{input('result_metric', 'chart', 'e.g. Keyword rank 18 to 6, 240 visits, 12 leads')}</Field>
            <Field label="Notes">{input('notes', 'receipt', 'Blockers, links, next steps')}</Field>
          </ScrollView>

          <View style={styles.footer}>
            {failed ? <Text style={styles.error}>{failed}</Text> : null}
            <View style={styles.buttons}>
              <Pressable onPress={onClose} style={[styles.btn, styles.btnSoft]} accessibilityRole="button"><Text style={styles.btnSoftText}>Cancel</Text></Pressable>
              <Pressable onPress={save} disabled={saving} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">
                {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.btnPrimaryText}>Save task</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <PickerSheet
        visible={!!pick}
        title={pick ? pickTitle[pick] : ''}
        searchable={pick === 'employee_id'}
        options={pick ? pickOptions[pick] : []}
        selected={pick === 'branch' ? branch : pick ? values[pick] ?? '' : ''}
        onSelect={v => {
          if (pick) {
            set(pick, v);
          }
          if (pick === 'employee_id') {
            set('branch', ''); // follow the new employee's branch
          }
          setPick(null);
        }}
        onClose={() => setPick(null)}
      />
      <DatePickerSheet
        visible={!!dateFor}
        title={dateFor ? DATE_LABEL[dateFor] : 'Select date'}
        value={dateFor ? isoToDmy(values[dateFor] ?? '') : ''}
        onSelect={v => { if (dateFor) { set(dateFor, dmyToIso(v)); } }}
        onClose={() => setDateFor(null)}
      />
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.surface },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: c.primarySoft, borderBottomWidth: 1, borderBottomColor: c.border },
    headIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    headTitle: { fontSize: 19, fontWeight: '800', color: c.text },
    headSub: { fontSize: 12, fontWeight: '600', color: c.textSecondary, marginTop: 2 },
    body: { padding: 16, gap: 14 },
    input: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, backgroundColor: c.surface },
    locked: { backgroundColor: c.subtleBackground },
    inputText: { fontSize: 14, color: c.text },
    textInput: { paddingVertical: 8 },
    footer: { padding: 14, gap: 8, backgroundColor: c.subtleBackground, borderTopWidth: 1, borderTopColor: c.border },
    buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    error: { fontSize: 12, color: c.error, textAlign: 'center' },
    btn: { minWidth: 100, paddingHorizontal: 18, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    btnSoft: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    btnSoftText: { fontSize: 14, fontWeight: '800', color: c.textSecondary },
    btnPrimary: { backgroundColor: c.primary },
    btnPrimaryText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
  });

export default memo(TaskFormModal);
