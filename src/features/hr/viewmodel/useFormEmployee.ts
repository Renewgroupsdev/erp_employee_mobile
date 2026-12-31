import { useEffect, useState } from 'react';

import { Employee } from '../model/hr';
import { HrService } from '../service/hrService';

/** The picked employee (locked when only one is visible), with the salary from GET hr/employees/{id} */
export const useFormEmployee = (visible: boolean, employees: readonly Employee[]) => {
  const [id, setId] = useState('');
  const [detail, setDetail] = useState<Employee>();
  const only = employees.length === 1 ? employees[0] : undefined;
  const emp = only ?? employees.find(e => String(e.id) === id);
  const empId = emp ? String(emp.id) : '';

  useEffect(() => {
    if (!visible) {
      setId('');
    }
  }, [visible]);

  useEffect(() => {
    setDetail(undefined);
    if (!visible || !empId) {
      return undefined;
    }
    const controller = new AbortController();
    HrService.employee(empId, controller.signal)
      .then(e => !controller.signal.aborted && setDetail(e))
      .catch(() => undefined); // no salary: the form shows "-"
    return () => controller.abort();
  }, [visible, empId]);

  const gross = detail?.monthlyGross ?? emp?.monthlyGross;
  return { emp, empId, gross: typeof gross === 'number' ? gross : undefined, locked: !!only, setId };
};
