import { useCallback, useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { AppAlert } from '../../../shared/alert';

import { useSessionUser } from '../../login/model/sessionUser';
import {
  EmployeeProfile,
  DashboardSheet,
  EditableContact,
} from '../model/dashboard.types';
import {
  ContactErrors,
  getInitials,
  getLicenseStatus,
  hasContactErrors,
  validateContact,
} from '../model/dashboard.utils';

/**
 * Profile sheets: ID card, edit contact, license, call / email.
 * (The shared dashboard logic: widgets, data loading, menu, reload on focus
 *  lives in features/dashboard/viewmodel/useDashboardViewModel.ts.)
 *
 * To use your API: load the profile in a useEffect and call setManager(...).
 */
/** No profile API is connected yet: everything is blank except what the login response gives */
const EMPTY_PROFILE: EmployeeProfile = {
  clinicName: 'Renew Plus',
  firstName: '',
  fullName: '',
  role: '',
  onDuty: false,
  employeeId: '',
  branchCode: '',
  joined: '',
  phone: '',
  email: '',
  extension: '',
  emergencyName: '',
  emergencyRelation: '',
  emergencyPhone: '',
  qualification: '',
  licenseNo: '',
  licenseExpiry: '',
  experience: '',
  branchName: '',
  city: '',
  branchType: '',
  workingDays: '',
  workingHours: '',
  reportsTo: '',
  accessRole: '',
  permissions: '',
  twoFactor: false,
  lastLogin: '',
};

export const useProfileSheetsViewModel = () => {
  const user = useSessionUser(); // from the login response
  const [baseManager, setManager] = useState<EmployeeProfile>(EMPTY_PROFILE);
  // Name, role and employee ID always come from the login response
  const manager = useMemo<EmployeeProfile>(
    () =>
      user
        ? {
            ...baseManager,
            fullName: user.name ?? baseManager.fullName,
            firstName: user.name?.split(' ')[0] ?? baseManager.firstName,
            role: user.role_name ?? user.role ?? baseManager.role,
            employeeId: user.emp_code ?? baseManager.employeeId,
            branchName: user.branch?.name ?? baseManager.branchName,
            joined: user.join_date ?? baseManager.joined,
          }
        : baseManager,
    [baseManager, user],
  );

  const [sheet, setSheet] = useState<DashboardSheet>('none');
  const [draft, setDraft] = useState<EditableContact>({ phone: '', email: '', extension: '' });
  const [draftErrors, setDraftErrors] = useState<ContactErrors>({});

  const initials = useMemo(() => getInitials(manager.fullName) || 'MN', [manager.fullName]);
  const license = useMemo(() => getLicenseStatus(manager.licenseExpiry), [manager.licenseExpiry]);

  const closeSheet = useCallback(() => setSheet('none'), []);
  const openIdCard = useCallback(() => setSheet('idCard'), []);

  const openEdit = useCallback(() => {
    setDraft({ phone: manager.phone, email: manager.email, extension: manager.extension });
    setDraftErrors({});
    setSheet('edit');
  }, [manager.phone, manager.email, manager.extension]);

  const changeDraft = useCallback((field: keyof EditableContact, value: string) => {
    setDraft(prev => ({ ...prev, [field]: value }));
    setDraftErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const saveDraft = useCallback(() => {
    const errors = validateContact(draft);
    setDraftErrors(errors);
    if (hasContactErrors(errors)) {
      return;
    }
    // TODO: send to your API before updating the screen
    setManager(prev => ({
      ...prev,
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      extension: draft.extension.trim(),
    }));
    setSheet('none');
  }, [draft]);

  const callManager = useCallback(() => {
    Linking.openURL(`tel:${manager.phone.replace(/[^\d+]/g, '')}`).catch(() =>
      AppAlert.show('Can’t make a call', 'Calling isn’t available on this device.'),
    );
  }, [manager.phone]);

  const emailManager = useCallback(() => {
    Linking.openURL(`mailto:${manager.email}`).catch(() =>
      AppAlert.show('No email app', 'Install or set up an email app to send email.'),
    );
  }, [manager.email]);

  const renewLicense = useCallback(() => {
    AppAlert.show(
      'Renew license',
      'Upload the renewed license copy or contact HR to update your registration.',
    );
  }, []);

  return {
    manager,
    initials,
    license,

    sheet,
    draft,
    draftErrors,

    closeSheet,
    openIdCard,
    openEdit,
    changeDraft,
    saveDraft,
    callManager,
    emailManager,
    renewLicense,
  };
};

export type ProfileSheetsViewModel = ReturnType<typeof useProfileSheetsViewModel>;
