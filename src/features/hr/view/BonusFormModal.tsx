import React, { memo, useEffect, useState } from 'react';

import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { BonusValues, employeeLabel, monthLabel, newBonus } from '../model/appraisalForm';
import { Employee, formatRupees } from '../model/hr';
import { HrService } from '../service/hrService';
import { useFormEmployee } from '../viewmodel/useFormEmployee';
import BonusFields from './BonusFields';
import { FormShell, SelectBox, Summary } from './HrFormParts';

interface Props {
  visible: boolean;
  employees: readonly Employee[];
  onSaved: () => void;
  onClose: () => void;
}

/** "Add Bonus": POST hr/bonuses */
const BonusFormModal = ({ visible, employees, onSaved, onClose }: Props) => {
  const { emp, empId, gross, locked, setId } = useFormEmployee(visible, employees);
  const [values, setValues] = useState<BonusValues>(newBonus);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState('');
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setValues(newBonus());
      setErrors({});
      setFailed('');
    }
  }, [visible]);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!emp) { next.employee = 'Select an employee.'; }
    if (!Number(values.amount)) { next.amount = 'Enter the amount.'; }
    setErrors(next);
    if (Object.keys(next).length) {
      return;
    }
    setSaving(true);
    setFailed('');
    try {
      await HrService.createBonus({ employee_id: empId, type: values.type, amount: Number(values.amount), pay_month: values.payMonth, reason: values.reason.trim() });
      onSaved();
      onClose();
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <FormShell visible={visible} title="Add Bonus" subtitle="Admin reviews it, HR releases it, and payroll pays it with the chosen month." icon="receipt" saving={saving} error={failed} onClose={onClose} onSubmit={submit}>
        <Field label="Employee" required error={errors.employee}>
          <SelectBox icon="user" text={emp ? employeeLabel(emp) : ''} placeholder="Select employee" locked={locked} onPress={() => setPicker(true)} />
        </Field>
        <BonusFields values={values} onChange={setValues} gross={gross} error={errors.amount} />
        <Summary
          items={[
            { label: 'Employee', value: emp?.name ?? '-' },
            { label: 'Monthly gross', value: formatRupees(gross) },
            { label: 'Bonus', value: formatRupees(Number(values.amount)) },
            { label: 'Paid in', value: monthLabel(values.payMonth) },
          ]}
        />
        <PickerSheet visible={picker} searchable title="Employee" options={employees.map(e => ({ value: String(e.id), label: employeeLabel(e) }))} selected={empId} onSelect={v => { setId(v); setPicker(false); }} onClose={() => setPicker(false)} />
      </FormShell>
    </>
  );
};

export default memo(BonusFormModal);
