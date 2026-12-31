import React, { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { DatePickerSheet, dmyToIso, isoToDmy } from '../../../shared/ui/DatePickerSheet';
import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { BonusValues, cycles, employeeLabel, INCREMENT_BY_RATING, newBonus, RATINGS, salaryImpact, toIsoDate } from '../model/appraisalForm';
import { Employee, EmployeeTask, formatRupees } from '../model/hr';
import { HrService } from '../service/hrService';
import { useFormEmployee } from '../viewmodel/useFormEmployee';
import BonusFields from './BonusFields';
import { FormShell, InputBox, SelectBox, Summary } from './HrFormParts';

interface Props {
  visible: boolean;
  employees: readonly Employee[];
  /** An appraisal and / or bonus was saved */
  onSaved: () => void;
  onClose: () => void;
}

const start = () => {
  const last = cycles()[1];
  return { cycle: last.value, rating: 3, kpi: '75', increment: String(INCREMENT_BY_RATING[2]), effective: last.effective, strengths: '', improvements: '' };
};

/** "New Appraisal": POST hr/appraisals, plus POST hr/bonuses when the bonus box is ticked */
const AppraisalFormModal = ({ visible, employees, onSaved, onClose }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const { emp, empId, gross, locked, setId } = useFormEmployee(visible, employees);
  const [years] = useState(cycles);
  const [v, setV] = useState(start);
  const [withBonus, setWithBonus] = useState(false);
  const [bonus, setBonus] = useState<BonusValues>(newBonus);
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState('');
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState<'employee' | 'cycle' | null>(null);
  const [datePicker, setDatePicker] = useState(false);
  // Appraisal already saved but the bonus failed: a retry must not create it twice
  const saved = useRef(false);

  useEffect(() => {
    if (visible) {
      setV(start());
      setWithBonus(false);
      setBonus(newBonus());
      setErrors({});
      setFailed('');
      saved.current = false;
    }
  }, [visible]);

  useEffect(() => {
    setTasks([]);
    if (!visible || !empId) {
      return undefined;
    }
    const controller = new AbortController();
    HrService.employeeTasks(empId, controller.signal)
      .then(p => !controller.signal.aborted && setTasks(p.items ?? []))
      .catch(() => undefined);
    return () => controller.abort();
  }, [visible, empId]);

  const set = (patch: Partial<ReturnType<typeof start>>) => setV(prev => ({ ...prev, ...patch }));
  const year = years.find(y => y.value === v.cycle) ?? years[0];
  const inYear = tasks.filter(t => {
    const due = toIsoDate(t.due);
    return due >= year.from && due <= year.to;
  });
  const done = inYear.filter(t => t.status === 'Completed').length;
  const impact = salaryImpact(gross, Number(v.increment) || 0);
  const range = `1 Apr ${year.from.slice(0, 4)} - 31 Mar ${year.to.slice(0, 4)}`;

  const submit = async () => {
    const next: Record<string, string> = {};
    const kpi = Number(v.kpi);
    const increment = Number(v.increment);
    if (!emp) { next.employee = 'Select an employee.'; }
    if (!v.kpi || !(kpi >= 0 && kpi <= 100)) { next.kpi = 'Enter 0 to 100.'; }
    if (!v.increment || !(increment >= 0 && increment <= 100)) { next.increment = 'Enter 0 to 100.'; }
    if (withBonus && !Number(bonus.amount)) { next.amount = 'Enter the amount.'; }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }
    setSaving(true);
    setFailed('');
    try {
      if (!saved.current) {
        await HrService.createAppraisal({
          employee_id: empId,
          cycle: v.cycle,
          rating: v.rating,
          kpi,
          increment_pct: increment,
          effective: v.effective,
          strengths: v.strengths.trim(),
          improvements: v.improvements.trim(),
        });
        saved.current = true;
        onSaved();
      }
      if (withBonus) {
        await HrService.createBonus({ employee_id: empId, type: bonus.type, amount: Number(bonus.amount), pay_month: bonus.payMonth, reason: bonus.reason.trim() });
        onSaved();
      }
      onClose();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not save. Try again.';
      setFailed(saved.current ? `Appraisal saved, bonus not saved: ${message}` : message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell visible={visible} title="New Appraisal" subtitle="Submit it: the admin reviews and approves, then HR releases it to revise the salary." icon="idCard" saving={saving} error={failed} onClose={onClose} onSubmit={submit}>
      <Field label="Employee" required error={errors.employee}>
        <SelectBox icon="user" text={emp ? employeeLabel(emp) : ''} placeholder="Select employee" locked={locked} onPress={() => setPicker('employee')} />
      </Field>
      <Field label="Cycle">
        <SelectBox icon="refresh" text={v.cycle} placeholder="Select cycle" onPress={() => setPicker('cycle')} />
      </Field>

      <View style={styles.performance}>
        <Text style={styles.performanceTitle}>PERFORMANCE FROM TASKS</Text>
        <Text style={styles.muted}>{v.cycle} · {range}</Text>
        <Text style={styles.muted}>
          {inYear.length
            ? `${done} of ${inYear.length} tasks completed (${Math.round((done / inYear.length) * 100)}%).`
            : `No task with a due date in ${v.cycle}. Tasks logged in Tasks & Tracking are scored here.`}
        </Text>
      </View>

      <Field label="Rating (your review)">
        <View style={styles.stars}>
          {RATINGS.map((label, i) => (
            <Pressable key={label} onPress={() => set({ rating: i + 1, increment: String(INCREMENT_BY_RATING[i]) })} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${i + 1} stars, ${label}`}>
              <Text style={styles.star}>{i < v.rating ? '★' : '☆'}</Text>
            </Pressable>
          ))}
          <Text style={[styles.muted, styles.flex]}>{RATINGS[v.rating - 1]}</Text>
        </View>
      </Field>
      <Field label="KPI Score (%)" error={errors.kpi}>
        <InputBox icon="target" value={v.kpi} onChangeText={kpi => set({ kpi })} keyboardType="numeric" />
      </Field>
      <Field label="Increment (%)" error={errors.increment}>
        <InputBox icon="chart" value={v.increment} onChangeText={increment => set({ increment })} keyboardType="numeric" />
      </Field>
      <Field label="Effective From">
        <SelectBox icon="calendar" text={isoToDmy(v.effective)} placeholder="dd-mm-yyyy" onPress={() => setDatePicker(true)} />
      </Field>
      <Summary
        items={[
          { label: 'Current gross / month', value: formatRupees(impact?.current) },
          { label: 'Revised gross / month', value: formatRupees(impact?.revised) },
          { label: 'Monthly hike', value: formatRupees(impact?.monthly) },
          { label: 'Annual impact', value: formatRupees(impact?.annual) },
        ]}
      />
      <Field label="Strengths">
        <InputBox icon="check" multiline value={v.strengths} onChangeText={strengths => set({ strengths })} />
      </Field>
      <Field label="Areas of Improvement">
        <InputBox icon="edit" multiline value={v.improvements} onChangeText={improvements => set({ improvements })} />
      </Field>

      <Pressable onPress={() => setWithBonus(b => !b)} style={styles.stars} accessibilityRole="checkbox" accessibilityState={{ checked: withBonus }}>
        <View style={[styles.checkbox, withBonus && styles.checkboxOn]}>{withBonus ? <Text style={styles.tick}>✓</Text> : null}</View>
        <Text style={styles.bonusText}>Add bonus with this appraisal</Text>
      </Pressable>
      {withBonus ? <BonusFields compact values={bonus} onChange={setBonus} gross={gross} error={errors.amount} /> : null}

      <PickerSheet
        visible={!!picker}
        searchable={picker === 'employee'}
        title={picker === 'employee' ? 'Employee' : 'Cycle'}
        options={picker === 'employee' ? employees.map(e => ({ value: String(e.id), label: employeeLabel(e) })) : years.map(y => ({ value: y.value, label: y.value }))}
        selected={picker === 'employee' ? empId : v.cycle}
        onSelect={value => {
          if (picker === 'employee') {
            setId(value);
          } else {
            set({ cycle: value, effective: years.find(y => y.value === value)?.effective ?? v.effective });
          }
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
      <DatePickerSheet visible={datePicker} title="Effective From" value={isoToDmy(v.effective)} onSelect={d => set({ effective: dmyToIso(d) })} onClose={() => setDatePicker(false)} />
    </FormShell>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    performance: { padding: 12, gap: 6, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.border },
    performanceTitle: { fontSize: 12, fontWeight: '800', color: c.text, letterSpacing: 0.4 },
    muted: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    stars: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    star: { fontSize: 28, color: c.badge },
    checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    checkboxOn: { backgroundColor: c.primary },
    tick: { fontSize: 13, fontWeight: '900', color: c.onPrimary },
    bonusText: { fontSize: 14, fontWeight: '800', color: c.link },
  });

export default memo(AppraisalFormModal);
