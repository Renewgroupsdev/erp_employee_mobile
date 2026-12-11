import React, { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { CloseIcon, StethoscopeIcon } from '../../../shared/icons/Icons';
import { ProfileData, StepKey } from '../model/consultation.types';
import { ConsultationService } from '../service/consultationService';
import { useConsultation } from '../viewmodel/useConsultation';
import Stepper from './components/Stepper';
import ClinicalStep from './steps/ClinicalStep';
import PaymentStep, { payableOf } from './steps/PaymentStep';
import ProfileStep from './steps/ProfileStep';
import TermsStep from './steps/TermsStep';
import TreatmentStep from './steps/TreatmentStep';

const num = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Consultation Form: Profile & History -> Clinical Examination -> Treatment -> Payment -> Terms & Invoice.
 * Every step is saved with "Save & next" (PUT appointments/{id}/consultation/<step>); the server answers
 * with the whole consultation, so the stepper, prices and terms status always come from the server.
 */
const ConsultationScreen = ({ route, navigation }: ScreenProps<'Consultation'>) => {
  const { appointmentId } = route.params;
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const vm = useConsultation(appointmentId);
  const [showErrors, setShowErrors] = useState(false);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [termsBusy, setTermsBusy] = useState(false);

  const close = useCallback(() => navigation.goBack(), [navigation]);
  const changeStep = useCallback(() => {
    setShowErrors(false);
    setStepErrors({});
  }, []);

  /* ------- validation of the step on screen: returns the errors (empty = ok) ------- */
  const validate = useCallback((): Record<string, string> => {
    const out: Record<string, string> = {};
    const { data, profile, treatment, paymentDraft, lookups } = vm;
    if (!data) {
      return out;
    }
    switch (vm.step) {
      case 'profile':
        if (!profile?.name.trim()) {
          out.name = 'Enter the name';
        }
        if (profile?.age && !(parseInt(profile.age, 10) > 0 && parseInt(profile.age, 10) < 121)) {
          out.age = 'Enter a valid age';
        }
        if (profile?.email.trim() && !/^\S+@\S+\.\S+$/.test(profile.email.trim())) {
          out.email = 'Enter a valid e-mail';
        }
        break;
      case 'clinical':
        Object.assign(out, vm.clinicalIssues);
        break;
      case 'treatment':
        treatment?.items.forEach((it, i) => {
          const t = lookups.treatments.find(x => x.value === it.treatmentId);
          if (!t) {
            out[`item${i}`] = 'Select a treatment';
          }
          const n = parseInt(it.sittings, 10);
          if (!(n >= 1 && n <= (t?.maxSittings ?? 50))) {
            out[`sittings${i}`] = `Enter 1 to ${t?.maxSittings ?? 50}`;
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(it.startDate)) {
            out[`start${i}`] = 'Use YYYY-MM-DD';
          }
        });
        if (!treatment?.items.length) {
          out.item0 = 'Add a treatment';
        }
        break;
      case 'payment': {
        const p = paymentDraft;
        if (!p) {
          break;
        }
        const mode = lookups.paymentModes.find(m => m.value === p.mode);
        const needMode = p.decision === 'go_ahead' || !p.freeConsultation;
        if (needMode) {
          mode?.fields.forEach(f => {
            if (f.required && !(p.modeFields[f.key] ?? '').trim()) {
              out[`mode_${f.key}`] = `${f.label} is required`;
            }
          });
          if (!mode) {
            out.mode = 'Choose a payment mode';
          }
        }
        if (p.decision === 'go_ahead') {
          const adv = num(p.advance);
          const payable = payableOf(p);
          if (!adv) {
            out.advance = 'Enter the advance amount';
          } else if (p.minAdvance > 0 && adv < Math.min(p.minAdvance, payable)) {
            out.advance = `Minimum advance is ₹${p.minAdvance}`;
          } else if (adv > payable) {
            out.advance = 'Advance cannot be more than the total';
          }
          if (p.discount.enabled && p.discount.status === 'none') {
            out.discountValue = 'Send the discount to the branch manager, or switch it off';
          }
        } else if (!p.freeConsultation && !num(p.consultationFee)) {
          out.fee = 'Enter the consultation fee';
        }
        break;
      }
    }
    return out;
  }, [vm]);

  const onPrimary = useCallback(async () => {
    const errs = validate();
    setStepErrors(errs);
    setShowErrors(true);
    if (Object.keys(errs).length > 0) {
      return;
    }
    let ok = false;
    switch (vm.step) {
      case 'profile': {
        const p = vm.profile as ProfileData;
        ok = await vm.saveStep('profile', { name: p.name.trim(), age: p.age ? parseInt(p.age, 10) : null, gender: p.gender || null, email: p.email.trim() || null, source: p.source || null });
        break;
      }
      case 'clinical':
        ok = await vm.saveStep('clinical', { values: vm.clinical });
        break;
      case 'treatment':
        ok = await vm.saveStep('treatment', {
          items: vm.treatment?.items.map(i => ({ treatmentId: i.treatmentId, sittings: parseInt(i.sittings, 10), gapDays: parseInt(i.gapDays, 10) || 0, startDate: i.startDate })),
          suggestion: vm.treatment?.suggestion.trim() || null,
        });
        break;
      case 'payment': {
        const p = vm.paymentDraft;
        if (!p) {
          return;
        }
        ok = await vm.saveStep('payment', {
          decision: p.decision,
          mode: p.mode || null,
          modeFields: p.modeFields,
          advance: num(p.advance),
          freeConsultation: p.freeConsultation,
          consultationFee: num(p.consultationFee),
          discount: { enabled: p.discount.enabled, type: p.discount.type, value: num(p.discount.value), reason: p.discount.reason.trim() || null },
        });
        break;
      }
    }
    if (ok) {
      changeStep();
    }
  }, [vm, validate, changeStep]);

  const sendDiscount = useCallback(async () => {
    const d = vm.paymentDraft?.discount;
    const errs: Record<string, string> = {};
    if (!d || !num(d.value)) {
      errs.discountValue = 'Enter the discount';
    }
    if (!d?.reason.trim()) {
      errs.discountReason = 'Tell the manager why';
    }
    setStepErrors(errs);
    setShowErrors(true);
    if (!d || Object.keys(errs).length) {
      return;
    }
    const ok = await vm.run(() => ConsultationService.requestDiscount(appointmentId, { type: d.type, value: num(d.value), reason: d.reason.trim() }), 'Could not send');
    if (ok) {
      AppAlert.show('Sent', 'The branch manager will approve or reject this discount.');
    }
  }, [vm, appointmentId]);

  const checkTerms = useCallback(async () => {
    setTermsBusy(true);
    try {
      const r = await ConsultationService.terms(appointmentId);
      if (vm.data) {
        vm.setData({ ...vm.data, terms: r.terms, status: r.status });
      }
    } catch (e) {
      AppAlert.show('Could not check', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setTermsBusy(false);
    }
  }, [appointmentId, vm]);

  const acceptInPerson = useCallback(() => {
    AppAlert.show('Accepted in person?', 'Confirm the customer has read and accepted the terms in front of you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => vm.run(() => ConsultationService.termsAction(appointmentId, 'accept-in-person'), 'Could not save') },
    ]);
  }, [vm, appointmentId]);

  const primaryLabel = useMemo(() => {
    if (vm.step === 'payment') {
      const p = vm.paymentDraft;
      return p?.decision === 'consult_only' ? (p.freeConsultation ? 'Save free consultation' : 'Save consultation') : 'Save & send terms';
    }
    return 'Save & next';
  }, [vm.step, vm.paymentDraft]);

  /* ------- states ------- */
  if (vm.loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (vm.error || !vm.data || !vm.profile || !vm.treatment || !vm.paymentDraft) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>{vm.error ?? 'Could not load the consultation.'}</Text>
        <Pressable onPress={vm.reload} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
        <Pressable onPress={close} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.closeLink}>Close</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const data = vm.data;
  const isTerms = vm.step === 'terms';

  const body = (() => {
    switch (vm.step as StepKey) {
      case 'profile':
        return <ProfileStep appointmentId={appointmentId} profile={vm.profile as ProfileData} lookups={vm.lookups} onChange={vm.setProfile} errors={showErrors ? stepErrors : {}} />;
      case 'clinical':
        return <ClinicalStep schema={data.schema} values={vm.clinical} onChange={vm.setClinicalValue} errors={stepErrors} showErrors={showErrors} />;
      case 'treatment':
        return <TreatmentStep treatment={vm.treatment} lookups={vm.lookups} onChange={vm.setTreatment} errors={showErrors ? stepErrors : {}} />;
      case 'payment':
        return (
          <PaymentStep
            payment={vm.paymentDraft}
            lookups={vm.lookups}
            phone={data.profile.phone}
            onChange={vm.setPaymentDraft}
            errors={showErrors ? stepErrors : {}}
            sending={vm.saving}
            onSendDiscount={sendDiscount}
          />
        );
      default:
        return <TermsStep terms={data.terms} busy={termsBusy || vm.saving} onCheck={checkTerms} onResend={() => vm.run(() => ConsultationService.termsAction(appointmentId, 'resend'), 'Could not send')} onAcceptInPerson={acceptInPerson} />;
    }
  })();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <StethoscopeIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{data.title}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{data.subtitle}</Text>
        </View>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close consultation">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <Stepper steps={data.steps} active={vm.step} onPress={k => { changeStep(); vm.goTo(k); }} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          {body}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable onPress={close} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Close</Text>
          </Pressable>
          {vm.index > 0 ? (
            <Pressable onPress={() => { changeStep(); vm.goBack(); }} accessibilityRole="button" style={styles.ghost}>
              <Text style={styles.ghostText}>← Back</Text>
            </Pressable>
          ) : null}
          {isTerms ? null : (
            <Pressable onPress={onPrimary} disabled={vm.saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || vm.saving) && styles.pressed]}>
              {vm.saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{primaryLabel} →</Text>}
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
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
    content: { padding: 16, paddingBottom: 28 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(ConsultationScreen);
