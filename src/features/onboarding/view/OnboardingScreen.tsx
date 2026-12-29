import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toApiError } from '../../../core/api';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { AppButton } from '../../../shared/components';
import { CheckIcon, ClockIcon, CloseIcon, IdCardIcon } from '../../../shared/icons/Icons';
import { useDeadline } from '../../../shared/ui/deadline';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { pickFile } from '../../consultation/service/filePicker';
import { Card, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { digits, EmpStepKey, KycDocument } from '../../hr/model/employeeForm';
import FormStepper from '../../hr/view/components/FormStepper';
import { bankBody, bankErrors, Errors, kycBody, kycErrors, Onboarding, uploadErrors } from '../model/onboarding';
import { OnboardingService } from '../service/onboardingService';

/**
 * The employee's own KYC and bank details, asked after HR created the login.
 * Opened from the dashboard popup. The server says which steps, which documents and until when.
 */
const OnboardingScreen = ({ navigation }: ScreenProps<'Onboarding'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [data, setData] = useState<Onboarding | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<EmpStepKey>('kyc');
  const [reached, setReached] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [picker, setPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const mounted = useRef(true);
  const limit = useDeadline(data?.deadline);

  const load = useCallback(() => {
    setLoadError(null);
    OnboardingService.load().then(
      d => {
        if (mounted.current) {
          setData(d);
          setStep(d.steps[0].key);
        }
      },
      e => mounted.current && setLoadError(toApiError(e).message),
    );
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const close = navigation.goBack;

  if (!data || data.completed) {
    return (
      <SafeAreaView style={styles.center}>
        {data?.completed ? (
          <>
            <View style={styles.doneIcon}><CheckIcon color={colors.successText} size={30} strokeWidth={3} /></View>
            <Text style={styles.doneTitle}>All done</Text>
            <Text style={styles.message}>Your KYC and bank details are saved.</Text>
            <AppButton title="Close" onPress={close} />
          </>
        ) : loadError ? (
          <>
            <Text style={styles.message}>{loadError}</Text>
            <AppButton title="Retry" onPress={load} />
            <Pressable onPress={close} accessibilityRole="button" hitSlop={10}><Text style={styles.link}>Close</Text></Pressable>
          </>
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </SafeAreaView>
    );
  }

  const { kyc, statutory: bank, steps, kycTypes, requiredDocuments } = data;
  const index = steps.findIndex(s => s.key === step);
  const isLast = index === steps.length - 1;
  const busy = saving || uploading;

  const clearErrors = (...keys: string[]) => setErrors(old => Object.fromEntries(Object.entries(old).filter(([k]) => !keys.includes(k))));
  const setKyc = (patch: Partial<Onboarding['kyc']>) => {
    setData(d => d && { ...d, kyc: { ...d.kyc, ...patch } });
    clearErrors('file', ...Object.keys(patch));
  };
  const setBank = (patch: Partial<Onboarding['statutory']>) => {
    setData(d => d && { ...d, statutory: { ...d.statutory, ...patch } });
    clearErrors(...Object.keys(patch));
  };

  const upload = async () => {
    const e = uploadErrors(kyc);
    setErrors(e);
    if (Object.keys(e).length) {
      return;
    }
    const file = await pickFile('history_document');
    if (!file || !mounted.current) {
      return;
    }
    setUploading(true);
    try {
      const doc = await OnboardingService.uploadDocument(kyc.documentType, kyc.documentNumber.trim().toUpperCase(), file);
      if (mounted.current) {
        // Empty boxes: ready for the next document
        setData(d => d && { ...d, kyc: { documentType: '', documentNumber: '', documents: [...d.kyc.documents, doc] } });
        setErrors({});
      }
    } catch (err) {
      AppAlert.show('Could not upload', toApiError(err).message);
    } finally {
      if (mounted.current) {
        setUploading(false);
      }
    }
  };

  const remove = (doc: KycDocument) =>
    AppAlert.confirm({
      title: 'Remove document?',
      message: `${doc.typeLabel} will be deleted.`,
      confirmText: 'Remove',
      destructive: true,
      onConfirm: async () => {
        try {
          await OnboardingService.removeDocument(doc.id);
          setData(d => d && { ...d, kyc: { ...d.kyc, documents: d.kyc.documents.filter(x => x.id !== doc.id) } });
        } catch (err) {
          AppAlert.show('Could not remove', toApiError(err).message);
        }
      },
    });

  const save = async () => {
    const e = step === 'kyc' ? kycErrors(data) : bankErrors(bank);
    setErrors(e);
    if (Object.keys(e).length) {
      return;
    }
    setSaving(true);
    try {
      const saved = await OnboardingService.saveStep(step, step === 'kyc' ? kycBody(kyc) : bankBody(bank));
      if (!mounted.current) {
        return;
      }
      if (!isLast) {
        // Bank details typed before going back to KYC are not saved yet: keep them
        setData({ ...saved, steps, statutory: { ...bank, pan: saved.statutory.pan, aadhaar: saved.statutory.aadhaar } });
        setReached(r => Math.max(r, index + 1));
        setStep(steps[index + 1].key);
        return;
      }
      // The dashboard loads again when it opens: its popup status comes from the server
      AppAlert.show('Details submitted', 'Thank you. Your KYC and bank details are saved.', [{ text: 'Done', onPress: close }], { tone: 'success', onDismiss: close });
    } catch (err) {
      AppAlert.show('Could not save', toApiError(err).message);
    } finally {
      if (mounted.current) {
        setSaving(false);
      }
    }
  };

  const openStep = (key: EmpStepKey) => {
    setErrors({});
    setStep(key);
  };

  const kycBodyView = (
    <>
      <SectionTitle icon="idCard" title="KYC documents" />
      {requiredDocuments.length ? (
        <View style={styles.needRow}>
          {requiredDocuments.map(t => {
            const done = kyc.documents.some(d => d.type === t);
            return (
              <View key={t} style={[styles.need, done && styles.needDone]}>
                {done ? <CheckIcon color={colors.successText} size={13} strokeWidth={3} /> : null}
                <Text style={[styles.needText, done && styles.needTextDone]}>{kycTypes.find(k => k.value === t)?.label ?? t}{done ? '' : ' needed'}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
      <Card>
        <Labeled label="Document type" required error={errors.documentType}>
          <SelectBox value={kycTypes.find(k => k.value === kyc.documentType)?.label ?? ''} placeholder="Select" icon="idCard" invalid={!!errors.documentType} onPress={() => setPicker(true)} />
        </Labeled>
        <Labeled label={kyc.documentType === 'aadhaar' ? 'Aadhaar no (12 digits)' : 'Document number'} required error={errors.documentNumber}>
          <IconInput
            value={kyc.documentNumber}
            onChangeText={v => setKyc({ documentNumber: kyc.documentType === 'aadhaar' ? digits(v, 12) : v.slice(0, 40) })}
            placeholder={kyc.documentType === 'aadhaar' ? '123456789012' : 'Number'}
            keyboardType={kyc.documentType === 'aadhaar' ? 'number-pad' : 'default'}
            autoCapitalize="characters"
            invalid={!!errors.documentNumber}
          />
        </Labeled>
        <Pressable onPress={upload} disabled={busy} accessibilityRole="button" style={[styles.uploadBtn, !!errors.file && styles.uploadBad]}>
          {uploading ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.uploadText}>Choose file (image or PDF, max 1 MB)</Text>}
        </Pressable>
        {errors.file ? <Text style={styles.error}>{errors.file}</Text> : null}
      </Card>
      {kyc.documents.length === 0 ? <Text style={styles.hint}>No documents uploaded yet.</Text> : null}
      {kyc.documents.map(d => (
        <View key={d.id} style={styles.docRow}>
          <View style={styles.docIcon}><CheckIcon color={colors.successText} size={16} strokeWidth={3} /></View>
          <View style={styles.flex}>
            <Text style={styles.docTitle} numberOfLines={1}>{[d.typeLabel, d.number].filter(Boolean).join(' · ')}</Text>
            <Text style={styles.hint} numberOfLines={1}>{[d.name, d.size].filter(Boolean).join(' · ')}</Text>
          </View>
          <Pressable onPress={() => remove(d)} disabled={busy} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${d.typeLabel}`}>
            <CloseIcon color={colors.error} size={18} />
          </Pressable>
        </View>
      ))}
    </>
  );

  const bankBodyView = (
    <>
      <SectionTitle icon="receipt" title="Bank details" />
      <Card>
        <Labeled label="Bank name" required error={errors.bankName}>
          <IconInput icon="building" value={bank.bankName} onChangeText={v => setBank({ bankName: v.slice(0, 80) })} placeholder="Bank" invalid={!!errors.bankName} />
        </Labeled>
        <Labeled label="Account no" required error={errors.accountNo}>
          <IconInput value={bank.accountNo} onChangeText={v => setBank({ accountNo: digits(v, 20) })} placeholder="Account number" keyboardType="number-pad" invalid={!!errors.accountNo} />
        </Labeled>
        <Labeled label="IFSC" required error={errors.ifsc}>
          <IconInput value={bank.ifsc} onChangeText={v => setBank({ ifsc: v.toUpperCase().slice(0, 11) })} placeholder="HDFC0001234" autoCapitalize="characters" invalid={!!errors.ifsc} />
        </Labeled>
        <Labeled label="UAN (PF)" error={errors.uan} hint="Leave empty if you have none">
          <IconInput value={bank.uan} onChangeText={v => setBank({ uan: digits(v, 12) })} placeholder="12-digit UAN" keyboardType="number-pad" invalid={!!errors.uan} />
        </Labeled>
      </Card>
    </>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}><IdCardIcon color={colors.onPrimary} size={20} /></View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">Complete your details</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{steps.map(s => s.label).join(' and ')}</Text>
        </View>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      {limit || data.message ? (
        <View style={[styles.limit, limit?.urgent && styles.limitUrgent]}>
          <ClockIcon color={limit?.urgent ? colors.error : colors.warningText} size={18} strokeWidth={2.2} />
          <View style={styles.flex}>
            {limit ? <Text style={[styles.limitTitle, limit.urgent && styles.limitTitleUrgent]}>{`${limit.left} · until ${limit.until}`}</Text> : null}
            {data.message ? <Text style={styles.limitText}>{data.message}</Text> : null}
          </View>
        </View>
      ) : null}

      {steps.length > 1 ? <FormStepper steps={steps} step={step} reached={reached} onStep={openStep} /> : null}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {step === 'kyc' ? kycBodyView : bankBodyView}
        </ScrollView>
        <View style={styles.footer}>
          {index > 0 ? (
            <Pressable onPress={() => openStep(steps[index - 1].key)} disabled={busy} accessibilityRole="button" style={styles.ghost}>
              <Text style={styles.ghostText}>← Back</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={save} disabled={busy} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || busy) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{isLast ? 'Submit' : 'Save & next →'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <PickerSheet visible={picker} title="Document type" options={kycTypes} selected={kyc.documentType} onSelect={v => setKyc({ documentType: v, documentNumber: '' })} onClose={() => setPicker(false)} />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32, backgroundColor: c.background },
    message: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    link: { color: c.textSecondary, fontWeight: '700' },
    doneIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: c.successSoft },
    doneTitle: { fontSize: 19, fontWeight: '800', color: c.text },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 17, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    limit: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.warningBackground },
    limitUrgent: { backgroundColor: c.errorBackground },
    limitTitle: { fontSize: 13, fontWeight: '800', color: c.warningText },
    limitTitleUrgent: { color: c.error },
    limitText: { fontSize: 12.5, color: c.text, marginTop: 1 },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    needRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    need: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, backgroundColor: c.warningBackground },
    needDone: { backgroundColor: c.successSoft },
    needText: { fontSize: 12, fontWeight: '700', color: c.warningText },
    needTextDone: { color: c.successText },
    uploadBtn: { minHeight: 46, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    uploadBad: { borderColor: c.error },
    uploadText: { fontSize: 13.5, fontWeight: '800', color: c.link },
    error: { fontSize: 12, color: c.error },
    hint: { fontSize: 12, color: c.textSecondary },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    docIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.successSoft },
    docTitle: { fontSize: 13.5, fontWeight: '800', color: c.text },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 46, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.8 },
  });

export default memo(OnboardingScreen);
