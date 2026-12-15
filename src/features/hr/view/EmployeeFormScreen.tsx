import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { CheckIcon, CloseIcon, UserIcon } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { Card, Chips, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { pickFile, PickedFile } from '../../consultation/service/filePicker';
import {
  digits,
  dmyToIso,
  EMP_STEPS,
  EmployeeForm,
  EmployeeLookups,
  EMPTY_EMP_FORM,
  EMPTY_EMP_LOOKUPS,
  EMPTY_SUMMARY,
  EmpStepKey,
  maskDmy,
  money,
  Opt,
  SalarySummary,
} from '../model/employeeForm';
import { EmployeeFormService } from '../service/employeeFormService';
import MultiSelectSheet from './components/MultiSelectSheet';

type Errors = Record<string, string>;
type SalaryKey = keyof EmployeeForm['salary'];

const labelOf = (list: Opt[], v: string) => list.find(o => o.value === v)?.label ?? '';
const orNull = (t: string) => (t.trim() ? t.trim() : null);
const numOrNull = (t: string) => (t.trim() === '' || Number.isNaN(Number(t)) ? null : Number(t));

/**
 * Add / Edit Employee: Personal -> Job -> KYC -> Bank -> Salary.
 * "Save & next" sends the step to the API (the first one creates the employee, the rest update it).
 * Dropdown lists, saved values and the salary split / totals all come from the server.
 */
const EmployeeFormScreen = ({ route, navigation }: ScreenProps<'EmployeeForm'>) => {
  const editId = route.params?.employeeId ?? '';
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [lookups, setLookups] = useState<EmployeeLookups>(EMPTY_EMP_LOOKUPS);
  const [form, setForm] = useState<EmployeeForm>(EMPTY_EMP_FORM);
  const [summary, setSummary] = useState<SalarySummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<EmpStepKey>('personal');
  const [reached, setReached] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [picker, setPicker] = useState<string | null>(null);
  const [multi, setMulti] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<PickedFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewSeq = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (previewTimer.current) {
        clearTimeout(previewTimer.current);
      }
    };
  }, []);

  /* ------- load lists + saved values ------- */
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setLoadError(null);
    EmployeeFormService.load(editId || undefined, c.signal)
      .then(r => {
        setLookups(r.lookups);
        setForm(r.form);
        setSummary(r.summary);
        if (editId) {
          setReached(EMP_STEPS.length - 1);
        }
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
  }, [editId, attempt]);

  const setSec = useCallback(<K extends 'personal' | 'job' | 'kyc' | 'statutory' | 'salary'>(sec: K, patch: Partial<EmployeeForm[K]>) => {
    setForm(prev => ({ ...prev, [sec]: { ...prev[sec], ...patch } }));
    setErrors(prev => {
      const next = { ...prev };
      Object.keys(patch).forEach(k => delete next[k]);
      return next;
    });
  }, []);

  /* ------- salary: the server splits and totals ------- */
  const onSalary = useCallback(
    (key: SalaryKey, text: string) => {
      const clean = text.replace(/[^0-9.]/g, '');
      setSec('salary', { [key]: clean } as Partial<EmployeeForm['salary']>);
      if (previewTimer.current) {
        clearTimeout(previewTimer.current);
      }
      previewTimer.current = setTimeout(async () => {
        const seq = ++previewSeq.current;
        try {
          const cur = { ...form.salary, [key]: clean };
          const r = await EmployeeFormService.salaryPreview({
            changed: key,
            gross: numOrNull(cur.gross),
            basic: numOrNull(cur.basic),
            hra: numOrNull(cur.hra),
            conveyance: numOrNull(cur.conveyance),
            specialAllowance: numOrNull(cur.specialAllowance),
            professionalTax: numOrNull(cur.professionalTax),
          });
          if (mounted.current && seq === previewSeq.current) {
            setForm(prev => ({ ...prev, salary: r.components }));
            setSummary(r.summary);
          }
        } catch {
          /* the next keystroke or "Save & next" will show the server message */
        }
      }, 500);
    },
    [form.salary, setSec],
  );

  /* ------- validation of the step on screen ------- */
  const validate = useCallback((): Errors => {
    const e: Errors = {};
    const { personal: p, job: j, kyc: k, statutory: t, salary: s } = form;
    switch (step) {
      case 'personal':
        if (!p.name.trim()) {
          e.name = 'Enter the full name';
        }
        if (p.mobile.length !== 10) {
          e.mobile = 'Enter a 10-digit mobile';
        }
        if (p.email.trim() && !/^\S+@\S+\.\S+$/.test(p.email.trim())) {
          e.email = 'Enter a valid e-mail';
        }
        if (p.dob && !dmyToIso(p.dob)) {
          e.dob = 'Use DD-MM-YYYY';
        }
        if (p.secondaryMobile && p.secondaryMobile.length !== 10) {
          e.secondaryMobile = 'Enter 10 digits';
        }
        if (!form.id || p.password) {
          if (p.password.length < 6) {
            e.password = 'Minimum 6 characters';
          }
          if (p.confirmPassword !== p.password) {
            e.confirmPassword = 'Passwords do not match';
          }
        }
        break;
      case 'job':
        if (!j.designationId) {
          e.designationId = 'Select a designation';
        }
        if (!j.belongsTo) {
          e.belongsTo = 'Choose Branch or Franchise';
        }
        if (!j.locationIds.length) {
          e.locationIds = 'Select at least one';
        }
        if (!dmyToIso(j.joiningDate)) {
          e.joiningDate = 'Use DD-MM-YYYY';
        }
        if (j.referrerMobile && j.referrerMobile.length !== 10) {
          e.referrerMobile = 'Enter 10 digits';
        }
        break;
      case 'kyc':
        if (!k.documentType) {
          e.documentType = 'Select a document type';
        }
        if (k.documentType === 'aadhaar' && k.documentNumber.length !== 12) {
          e.documentNumber = 'Aadhaar is 12 digits';
        } else if (!k.documentNumber.trim()) {
          e.documentNumber = 'Enter the document number';
        }
        break;
      case 'statutory':
        if (t.uan && t.uan.length !== 12) {
          e.uan = 'UAN is 12 digits';
        }
        if (t.ifsc && !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(t.ifsc)) {
          e.ifsc = 'Invalid IFSC';
        }
        break;
      case 'salary':
        if (!(Number(s.gross) > 0)) {
          e.gross = 'Enter the monthly gross';
        }
        break;
    }
    return e;
  }, [form, step]);

  const bodyOf = (): unknown => {
    const { personal: p, job: j, kyc: k, statutory: t, salary: s } = form;
    switch (step) {
      case 'personal':
        return {
          name: p.name.trim(),
          type: orNull(p.type),
          gender: orNull(p.gender),
          dob: dmyToIso(p.dob) || null,
          mobile: p.mobile,
          email: orNull(p.email),
          bloodGroup: orNull(p.bloodGroup),
          secondaryMobile: orNull(p.secondaryMobile),
          emergencyContact: orNull(p.emergencyContact),
          address: orNull(p.address),
          ...(p.password ? { password: p.password, passwordConfirmation: p.confirmPassword } : {}),
        };
      case 'job':
        return {
          designationId: j.designationId,
          departmentId: orNull(j.departmentId),
          belongsTo: j.belongsTo,
          locationIds: j.locationIds,
          joiningDate: dmyToIso(j.joiningDate),
          employmentType: orNull(j.employmentType),
          workMode: orNull(j.workMode),
          reportingTo: orNull(j.reportingTo),
          referralSource: orNull(j.referralSource),
          referredBy: orNull(j.referredBy),
          referrerMobile: orNull(j.referrerMobile),
        };
      case 'kyc':
        return { documentType: k.documentType, documentNumber: k.documentNumber.trim() };
      case 'statutory':
        return { uan: orNull(t.uan), bankName: orNull(t.bankName), accountNo: orNull(t.accountNo), ifsc: orNull(t.ifsc.toUpperCase()) };
      default:
        return {
          gross: numOrNull(s.gross),
          basic: numOrNull(s.basic),
          hra: numOrNull(s.hra),
          conveyance: numOrNull(s.conveyance),
          specialAllowance: numOrNull(s.specialAllowance),
          professionalTax: numOrNull(s.professionalTax),
        };
    }
  };

  const goTo = (k: EmpStepKey) => {
    const i = EMP_STEPS.findIndex(x => x.key === k);
    if (i <= reached) {
      setErrors({});
      setStep(k);
    }
  };

  const back = () => {
    const i = EMP_STEPS.findIndex(x => x.key === step);
    if (i > 0) {
      setErrors({});
      setStep(EMP_STEPS[i - 1].key);
    }
  };

  /* ------- "Save & next": send this step to the API ------- */
  const onNext = async () => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      return;
    }
    setSaving(true);
    try {
      const r = await EmployeeFormService.saveStep(form.id, step, bodyOf());
      if (!mounted.current) {
        return;
      }
      let saved = r.form;
      if (step === 'personal' && pendingPhoto && saved.id) {
        try {
          const url = await EmployeeFormService.uploadPhoto(saved.id, pendingPhoto);
          saved = { ...saved, personal: { ...saved.personal, photoUrl: url || saved.personal.photoUrl } };
          setPendingPhoto(null);
        } catch (e) {
          AppAlert.show('Photo not uploaded', e instanceof Error ? e.message : 'You can add it later by editing the employee.');
        }
      }
      setForm(saved);
      setSummary(r.summary);
      const i = EMP_STEPS.findIndex(x => x.key === step);
      if (i === EMP_STEPS.length - 1) {
        AppAlert.show(editId ? 'Employee updated' : 'Employee added', `${saved.personal.name}${saved.code ? ` · ${saved.code}` : ''}`, [
          { text: 'Done', onPress: () => navigation.goBack() },
        ]);
      } else {
        setReached(prev => Math.max(prev, i + 1));
        setStep(EMP_STEPS[i + 1].key);
      }
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      if (mounted.current) {
        setSaving(false);
      }
    }
  };

  /* ------- files ------- */
  const choosePhoto = async () => {
    const f = await pickFile('photo');
    if (!f) {
      return;
    }
    if (!form.id) {
      setPendingPhoto(f);
      return;
    }
    setBusy(true);
    try {
      const url = await EmployeeFormService.uploadPhoto(form.id, f);
      setSec('personal', { photoUrl: url });
    } catch (e) {
      AppAlert.show('Could not upload', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  const chooseDocument = async () => {
    const errs: Errors = {};
    if (!form.kyc.documentType) {
      errs.documentType = 'Select a document type';
    }
    if (!form.kyc.documentNumber.trim()) {
      errs.documentNumber = 'Enter the document number first';
    }
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    const f = await pickFile('history_document');
    if (!f) {
      return;
    }
    setBusy(true);
    try {
      const d = await EmployeeFormService.uploadDocument(form.id, form.kyc.documentType, form.kyc.documentNumber.trim(), f);
      setForm(prev => ({ ...prev, kyc: { ...prev.kyc, documents: [...prev.kyc.documents, d] } }));
    } catch (e) {
      AppAlert.show('Could not upload', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeDocument = (id: string) =>
    AppAlert.show('Remove document?', 'It will be deleted from this employee.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await EmployeeFormService.removeDocument(form.id, id);
            setForm(prev => ({ ...prev, kyc: { ...prev.kyc, documents: prev.kyc.documents.filter(d => d.id !== id) } }));
          } catch (e) {
            AppAlert.show('Could not remove', e instanceof Error ? e.message : 'Try again.');
          }
        },
      },
    ]);

  /* ------- dropdown sheet ------- */
  const sheets = useMemo<Record<string, { title: string; options: Opt[]; value: string; set: (v: string) => void }>>(() => {
    const { personal: p, job: j, kyc: k } = form;
    return {
      type: { title: 'Employee type', options: lookups.employeeTypes, value: p.type, set: v => setSec('personal', { type: v }) },
      gender: { title: 'Gender', options: lookups.genders, value: p.gender, set: v => setSec('personal', { gender: v }) },
      bloodGroup: { title: 'Blood group', options: lookups.bloodGroups, value: p.bloodGroup, set: v => setSec('personal', { bloodGroup: v }) },
      designationId: { title: 'Designation', options: lookups.designations, value: j.designationId, set: v => setSec('job', { designationId: v }) },
      departmentId: { title: 'Department', options: lookups.departments, value: j.departmentId, set: v => setSec('job', { departmentId: v }) },
      employmentType: { title: 'Employment type', options: lookups.employmentTypes, value: j.employmentType, set: v => setSec('job', { employmentType: v }) },
      reportingTo: { title: 'Reporting to', options: lookups.reportingTo, value: j.reportingTo, set: v => setSec('job', { reportingTo: v }) },
      referralSource: { title: 'Referral source', options: lookups.referralSources, value: j.referralSource, set: v => setSec('job', { referralSource: v }) },
      documentType: { title: 'Document type', options: lookups.kycTypes, value: k.documentType, set: v => setSec('kyc', { documentType: v }) },
    };
  }, [form, lookups, setSec]);

  /* ------- states ------- */
  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (loadError) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>{loadError}</Text>
        <Pressable onPress={() => setAttempt(a => a + 1)} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.closeLink}>Close</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const { personal: p, job: j, kyc: k, statutory: t, salary: s } = form;
  const stepIndex = EMP_STEPS.findIndex(x => x.key === step);
  const isLast = stepIndex === EMP_STEPS.length - 1;
  const locations = j.belongsTo === 'franchise' ? lookups.franchises : lookups.branches;
  const locationNames = j.locationIds.map(id => labelOf(locations, id)).filter(Boolean).join(', ');
  const sheet = picker ? sheets[picker] : null;
  const photoUri = pendingPhoto?.uri || p.photoUrl;

  const select = (key: string, placeholder: string, icon?: string) => (
    <SelectBox value={labelOf(sheets[key].options, sheets[key].value)} placeholder={placeholder} icon={icon} invalid={!!errors[key]} onPress={() => setPicker(key)} />
  );
  const pair = (a: React.ReactNode, b: React.ReactNode) => (
    <View style={styles.pair}>
      <View style={styles.flex}>{a}</View>
      <View style={styles.flex}>{b}</View>
    </View>
  );

  const body = (() => {
    switch (step) {
      case 'personal':
        return (
          <>
            <SectionTitle icon="user" title="Personal details" />
            <View style={styles.photoRow}>
              <View style={styles.avatar}>
                {photoUri ? <Image source={{ uri: photoUri }} style={styles.avatarImg} /> : <UserIcon color={colors.primary} size={34} />}
              </View>
              <View style={styles.flex}>
                <Pressable onPress={choosePhoto} disabled={busy} accessibilityRole="button" style={styles.outlineBtn}>
                  {busy ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.outlineText}>{photoUri ? 'Change photo' : 'Upload photo'}</Text>}
                </Pressable>
                <Text style={styles.hint}>JPG, PNG or WebP, up to 1 MB.</Text>
              </View>
            </View>
            <Card>
              <Labeled label="Full name" required error={errors.name}>
                <IconInput icon="user" value={p.name} onChangeText={v => setSec('personal', { name: v })} placeholder="Employee name" invalid={!!errors.name} />
              </Labeled>
              {pair(
                <Labeled label="Type">{select('type', 'Select', 'users')}</Labeled>,
                <Labeled label="Gender">{select('gender', 'Select')}</Labeled>,
              )}
              {pair(
                <Labeled label="Date of birth" error={errors.dob}>
                  <IconInput icon="calendar" value={p.dob} onChangeText={v => setSec('personal', { dob: maskDmy(v) })} placeholder="DD-MM-YYYY" keyboardType="number-pad" invalid={!!errors.dob} />
                </Labeled>,
                <Labeled label="Blood group">{select('bloodGroup', 'Select')}</Labeled>,
              )}
              <Labeled label="Mobile" required error={errors.mobile}>
                <IconInput icon="phone" value={p.mobile} onChangeText={v => setSec('personal', { mobile: digits(v, 10) })} placeholder="10-digit mobile" keyboardType="number-pad" invalid={!!errors.mobile} />
              </Labeled>
              <Labeled label="Email" error={errors.email}>
                <IconInput value={p.email} onChangeText={v => setSec('personal', { email: v })} placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" invalid={!!errors.email} />
              </Labeled>
              {pair(
                <Labeled label="Secondary mobile" error={errors.secondaryMobile}>
                  <IconInput icon="phone" value={p.secondaryMobile} onChangeText={v => setSec('personal', { secondaryMobile: digits(v, 10) })} placeholder="Alternate" keyboardType="number-pad" invalid={!!errors.secondaryMobile} />
                </Labeled>,
                <Labeled label="Emergency contact">
                  <IconInput icon="phone" value={p.emergencyContact} onChangeText={v => setSec('personal', { emergencyContact: v })} placeholder="Relation - phone" />
                </Labeled>,
              )}
              <Labeled label="Address">
                <IconInput icon="map" value={p.address} onChangeText={v => setSec('personal', { address: v })} placeholder="Residential address" multiline />
              </Labeled>
            </Card>
            <SectionTitle icon="idCard" title="Login password" />
            <Card>
              <Labeled label="New password" required={!form.id} error={errors.password} hint={form.id ? 'Leave empty to keep the current password' : undefined}>
                <IconInput value={p.password} onChangeText={v => setSec('personal', { password: v })} placeholder="Minimum 6 characters" secureTextEntry autoCapitalize="none" invalid={!!errors.password} />
              </Labeled>
              <Labeled label="Confirm password" required={!form.id} error={errors.confirmPassword}>
                <IconInput value={p.confirmPassword} onChangeText={v => setSec('personal', { confirmPassword: v })} placeholder="Re-enter password" secureTextEntry autoCapitalize="none" invalid={!!errors.confirmPassword} />
              </Labeled>
            </Card>
          </>
        );
      case 'job':
        return (
          <>
            <SectionTitle icon="building" title="Job details" />
            <Card>
              <Labeled label="Designation" required error={errors.designationId}>
                {select('designationId', 'Select designation', 'idCard')}
              </Labeled>
              <Labeled label="Department">{select('departmentId', 'Select department', 'building')}</Labeled>
              <Labeled label="Belongs to" required error={errors.belongsTo}>
                <Chips options={lookups.belongsTo} selected={j.belongsTo ? [j.belongsTo] : []} onChange={v => setSec('job', { belongsTo: v[0], locationIds: [] })} />
              </Labeled>
              <Labeled label={j.belongsTo === 'franchise' ? 'Franchises' : 'Branches'} required error={errors.locationIds}>
                <SelectBox
                  value={locationNames}
                  placeholder={j.belongsTo ? `Select ${j.belongsTo === 'franchise' ? 'franchise(s)' : 'branch(es)'}` : 'Choose Branch or Franchise first'}
                  icon="building"
                  disabled={!j.belongsTo}
                  invalid={!!errors.locationIds}
                  onPress={() => setMulti(true)}
                />
              </Labeled>
              {pair(
                <Labeled label="Joining date" required error={errors.joiningDate}>
                  <IconInput icon="calendar" value={j.joiningDate} onChangeText={v => setSec('job', { joiningDate: maskDmy(v) })} placeholder="DD-MM-YYYY" keyboardType="number-pad" invalid={!!errors.joiningDate} />
                </Labeled>,
                <Labeled label="Employment type">{select('employmentType', 'Select', 'clock')}</Labeled>,
              )}
              <Labeled label="Work mode">
                <Chips options={lookups.workModes} selected={j.workMode ? [j.workMode] : []} onChange={v => setSec('job', { workMode: v[0] })} />
              </Labeled>
              <Labeled label="Reporting to">{select('reportingTo', 'Select', 'user')}</Labeled>
            </Card>
            <SectionTitle icon="users" title="Referral" />
            <Card>
              <Labeled label="Referral source">{select('referralSource', 'Not referred')}</Labeled>
              <Labeled label="Referred by">
                <IconInput icon="user" value={j.referredBy} onChangeText={v => setSec('job', { referredBy: v })} placeholder="Name of referrer" />
              </Labeled>
              <Labeled label="Referrer mobile" error={errors.referrerMobile}>
                <IconInput icon="phone" value={j.referrerMobile} onChangeText={v => setSec('job', { referrerMobile: digits(v, 10) })} placeholder="10-digit mobile" keyboardType="number-pad" invalid={!!errors.referrerMobile} />
              </Labeled>
            </Card>
          </>
        );
      case 'kyc':
        return (
          <>
            <SectionTitle icon="idCard" title="KYC documents" />
            <Card>
              <Labeled label="Document type" required error={errors.documentType}>
                {select('documentType', 'Select', 'idCard')}
              </Labeled>
              <Labeled
                label={k.documentType === 'aadhaar' ? 'Aadhaar no (12 digits)' : 'Document number'}
                required
                error={errors.documentNumber}
                hint={k.documentType === 'aadhaar' ? 'Statutory & Bank is filled from this.' : undefined}
              >
                <IconInput
                  value={k.documentNumber}
                  onChangeText={v => setSec('kyc', { documentNumber: k.documentType === 'aadhaar' ? digits(v, 12) : v })}
                  placeholder={k.documentType === 'aadhaar' ? '123456789012' : 'Number'}
                  keyboardType={k.documentType === 'aadhaar' ? 'number-pad' : 'default'}
                  autoCapitalize="characters"
                  invalid={!!errors.documentNumber}
                />
              </Labeled>
              <Pressable onPress={chooseDocument} disabled={busy} accessibilityRole="button" style={styles.uploadBtn}>
                {busy ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.outlineText}>Choose file (image or PDF, max 1 MB)</Text>}
              </Pressable>
            </Card>
            {k.documents.length === 0 ? <Text style={styles.hint}>No KYC documents uploaded yet.</Text> : null}
            {k.documents.map(d => (
              <View key={d.id} style={styles.docRow}>
                <View style={styles.flex}>
                  <Text style={styles.docTitle} numberOfLines={1}>
                    {d.typeLabel}
                    {d.number ? ` · ${d.number}` : ''}
                  </Text>
                  <Text style={styles.hint} numberOfLines={1}>
                    {d.name}
                    {d.size ? ` · ${d.size}` : ''}
                  </Text>
                </View>
                <Pressable onPress={() => removeDocument(d.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${d.name}`}>
                  <CloseIcon color={colors.error} size={18} />
                </Pressable>
              </View>
            ))}
          </>
        );
      case 'statutory':
        return (
          <>
            <SectionTitle icon="receipt" title="Statutory & bank" />
            <Card>
              {pair(
                <Labeled label="PAN" hint="From KYC documents">
                  <IconInput icon="idCard" value={t.pan} locked placeholder="From KYC documents" />
                </Labeled>,
                <Labeled label="Aadhaar" hint="From KYC documents">
                  <IconInput icon="idCard" value={t.aadhaar} locked placeholder="From KYC documents" />
                </Labeled>,
              )}
              <Labeled label="UAN (PF)" error={errors.uan}>
                <IconInput value={t.uan} onChangeText={v => setSec('statutory', { uan: digits(v, 12) })} placeholder="12-digit UAN" keyboardType="number-pad" invalid={!!errors.uan} />
              </Labeled>
              <Labeled label="Bank name">
                <IconInput icon="building" value={t.bankName} onChangeText={v => setSec('statutory', { bankName: v })} placeholder="Bank" />
              </Labeled>
              <Labeled label="Account no">
                <IconInput value={t.accountNo} onChangeText={v => setSec('statutory', { accountNo: digits(v, 20) })} placeholder="Account number" keyboardType="number-pad" />
              </Labeled>
              <Labeled label="IFSC" error={errors.ifsc}>
                <IconInput value={t.ifsc} onChangeText={v => setSec('statutory', { ifsc: v.toUpperCase().slice(0, 11) })} placeholder="HDFC0001234" autoCapitalize="characters" invalid={!!errors.ifsc} />
              </Labeled>
            </Card>
          </>
        );
      default: {
        const field = (label: string, key: SalaryKey, error?: string, required?: boolean) => (
          <Labeled label={label} required={required} error={error}>
            <IconInput icon="receipt" value={s[key]} onChangeText={v => onSalary(key, v)} placeholder="0" keyboardType="decimal-pad" invalid={!!error} />
          </Labeled>
        );
        const totals: [string, number][] = [
          ['Gross / month', summary.gross],
          ['PF', summary.pf],
          ['ESI', summary.esi],
          ['Net take-home', summary.netTakeHome],
          ['Annual CTC', summary.annualCtc],
        ];
        return (
          <>
            <SectionTitle icon="chart" title="Salary structure (monthly)" />
            <Card>
              {field('Monthly gross (₹)', 'gross', errors.gross, true)}
              <Text style={styles.hint}>Changing gross re-splits the components below.</Text>
              {pair(field('Basic', 'basic'), field('HRA', 'hra'))}
              {pair(field('Conveyance', 'conveyance'), field('Special allowance', 'specialAllowance'))}
              {field('Professional tax', 'professionalTax')}
            </Card>
            <View style={styles.totals}>
              {totals.map(([label, value]) => (
                <View key={label} style={styles.totalItem}>
                  <Text style={styles.totalLabel}>{label}</Text>
                  <Text style={styles.totalValue}>{money(value)}</Text>
                </View>
              ))}
            </View>
            {summary.warnings.map(w => (
              <Text key={w} style={styles.warning}>
                {w}
              </Text>
            ))}
          </>
        );
      }
    }
  })();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <UserIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>
            {editId ? 'Edit Employee' : 'Add Employee'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {form.code ? `${form.code} · ${p.name}` : 'Each step is saved when you tap Save & next'}
          </Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <View style={styles.stepper}>
        {EMP_STEPS.map((x, i) => {
          const on = x.key === step;
          const done = i <= reached && !on;
          const Icon = ICON_REGISTRY[x.icon] ?? UserIcon;
          return (
            <React.Fragment key={x.key}>
              {i > 0 ? <View style={[styles.line, i <= reached && styles.lineOn]} /> : null}
              <Pressable onPress={() => goTo(x.key)} disabled={i > reached} accessibilityRole="button" accessibilityLabel={x.label} style={styles.stepItem}>
                <View style={[styles.dot, done && styles.dotDone, on && styles.dotOn]}>
                  {done ? <CheckIcon color={colors.onPrimary} size={16} strokeWidth={3} /> : <Icon color={on ? colors.primary : colors.textSecondary} size={16} />}
                </View>
                <Text style={[styles.stepLabel, (on || done) && styles.stepLabelOn]} numberOfLines={1}>
                  {x.label}
                </Text>
              </Pressable>
            </React.Fragment>
          );
        })}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          {body}
        </ScrollView>
        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
          {stepIndex > 0 ? (
            <Pressable onPress={back} accessibilityRole="button" style={styles.ghost}>
              <Text style={styles.ghostText}>← Back</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={onNext} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{isLast ? 'Save employee' : 'Save & next →'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <PickerSheet visible={!!sheet} title={sheet?.title ?? ''} options={sheet?.options ?? []} selected={sheet?.value ?? ''} onSelect={v => sheet?.set(v)} onClose={() => setPicker(null)} />
      <MultiSelectSheet
        visible={multi}
        title={j.belongsTo === 'franchise' ? 'Select franchises' : 'Select branches'}
        options={locations}
        selected={j.locationIds}
        onChange={ids => setSec('job', { locationIds: ids })}
        onClose={() => setMulti(false)}
      />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: c.background },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retry: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    closeLink: { color: c.textSecondary, fontWeight: '700' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 17, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    stepper: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 10, paddingTop: 12, paddingBottom: 8, backgroundColor: c.surface },
    stepItem: { width: 58, alignItems: 'center', gap: 5 },
    dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip, borderWidth: 2, borderColor: 'transparent' },
    dotDone: { backgroundColor: c.primary },
    dotOn: { backgroundColor: c.surface, borderColor: c.primary },
    line: { flex: 1, height: 2, marginTop: 16, backgroundColor: c.mutedChip },
    lineOn: { backgroundColor: c.primary },
    stepLabel: { fontSize: 10.5, fontWeight: '700', color: c.textSecondary },
    stepLabelOn: { color: c.primary },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    pair: { flexDirection: 'row', gap: 10 },
    photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: { width: 76, height: 76, borderRadius: 38, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    avatarImg: { width: 76, height: 76 },
    outlineBtn: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    outlineText: { fontSize: 13.5, fontWeight: '800', color: c.primary },
    uploadBtn: { minHeight: 46, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    hint: { fontSize: 12, color: c.textSecondary, marginTop: 4 },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    docTitle: { fontSize: 13.5, fontWeight: '800', color: c.text },
    totals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    totalItem: { flexGrow: 1, flexBasis: '30%', padding: 12, borderRadius: 14, backgroundColor: c.primarySoft },
    totalLabel: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    totalValue: { fontSize: 15, fontWeight: '800', color: c.primarySoftText, marginTop: 2 },
    warning: { fontSize: 12, color: c.error },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(EmployeeFormScreen);
