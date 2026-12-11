import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AppAlert } from '../../../shared/alert';
import {
  ClinicalValues,
  Condition,
  Consultation,
  ConsultationLookups,
  FieldValue,
  ProfileData,
  SchemaField,
  SchemaSection,
  STEP_ORDER,
  StepKey,
  TreatmentData,
} from '../model/consultation.types';
import { ConsultationService } from '../service/consultationService';

const EMPTY_LOOKUPS: ConsultationLookups = { genders: [], sources: [], treatments: [], paymentModes: [] };

/** Does `values[field]` match one of the allowed answers? (also works for multi-select answers) */
export const matches = (c: Condition | null, values: ClinicalValues): boolean => {
  if (!c) {
    return true;
  }
  const v = values[c.field];
  const have = Array.isArray(v) ? v : typeof v === 'string' ? [v] : [];
  return have.some(x => c.in.includes(x));
};

export const isEmptyValue = (v: FieldValue | undefined): boolean => {
  if (v == null) {
    return true;
  }
  if (typeof v === 'string') {
    return v.trim() === '';
  }
  if (Array.isArray(v)) {
    return v.length === 0;
  }
  return Object.values(v).every(x => !x?.trim());
};

/** Required visible fields of the clinical step that are still empty (key -> message) */
export const clinicalErrors = (schema: SchemaSection[], values: ClinicalValues): Record<string, string> => {
  const out: Record<string, string> = {};
  schema.forEach(s => {
    if (!matches(s.visibleWhen, values)) {
      return;
    }
    s.fields.forEach((f: SchemaField) => {
      if (f.required && matches(f.visibleWhen, values) && isEmptyValue(values[f.key])) {
        out[f.key] = `${f.label} is required`;
      }
      const note = values[`${f.key}Note`];
      const picked = values[f.key];
      const needsNote = f.describeOn.length > 0 && (Array.isArray(picked) ? picked : [picked]).some(x => typeof x === 'string' && f.describeOn.includes(x));
      if (needsNote && matches(f.visibleWhen, values) && isEmptyValue(note)) {
        out[`${f.key}Note`] = 'Please describe';
      }
    });
  });
  return out;
};

/**
 * State of the Consultation wizard: loads the whole consultation, keeps the edits of every step in
 * local drafts, and saves a step with `saveStep` (the server answers with the full consultation).
 */
export const useConsultation = (appointmentId: string) => {
  const [data, setData] = useState<Consultation | null>(null);
  const [lookups, setLookups] = useState<ConsultationLookups>(EMPTY_LOOKUPS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<StepKey>('profile');

  // Drafts: what the user typed, sent on "Save & next"
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [clinical, setClinical] = useState<ClinicalValues>({});
  const [treatment, setTreatment] = useState<TreatmentData | null>(null);
  const [paymentDraft, setPaymentDraft] = useState<Consultation['payment'] | null>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** Puts a server answer into the state and into every draft */
  const apply = useCallback((c: Consultation) => {
    setData(c);
    setProfile(c.profile);
    setClinical(c.clinical);
    setTreatment(c.treatment);
    setPaymentDraft(c.payment);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ConsultationService.get(appointmentId);
      if (!mounted.current) {
        return;
      }
      setLookups(res.lookups);
      apply(res.consultation);
      setStep(res.consultation.currentStep);
    } catch (e) {
      if (mounted.current) {
        setError(e instanceof Error ? e.message : 'Could not load the consultation.');
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
      }
    }
  }, [appointmentId, apply]);

  useEffect(() => {
    load();
  }, [load]);

  const index = STEP_ORDER.indexOf(step);

  const setClinicalValue = useCallback((key: string, value: FieldValue) => {
    setClinical(prev => ({ ...prev, [key]: value }));
  }, []);

  /** Saves the step on screen, then moves on. Returns false when the server said no. */
  const saveStep = useCallback(
    async (key: Exclude<StepKey, 'terms'>, body: unknown, goNext = true): Promise<boolean> => {
      setSaving(true);
      try {
        const next = await ConsultationService.saveStep(appointmentId, key, body);
        if (!mounted.current) {
          return false;
        }
        apply(next);
        if (goNext) {
          setStep(STEP_ORDER[Math.min(STEP_ORDER.indexOf(key) + 1, STEP_ORDER.length - 1)]);
        }
        return true;
      } catch (e) {
        AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
        return false;
      } finally {
        if (mounted.current) {
          setSaving(false);
        }
      }
    },
    [appointmentId, apply],
  );

  /** Runs a server action that answers with the whole consultation (discount request, SMS resend ...) */
  const run = useCallback(
    async (action: () => Promise<Consultation>, failTitle: string): Promise<boolean> => {
      setSaving(true);
      try {
        const next = await action();
        if (mounted.current) {
          apply(next);
        }
        return true;
      } catch (e) {
        AppAlert.show(failTitle, e instanceof Error ? e.message : 'Try again.');
        return false;
      } finally {
        if (mounted.current) {
          setSaving(false);
        }
      }
    },
    [apply],
  );

  const goBack = useCallback(() => setStep(STEP_ORDER[Math.max(0, index - 1)]), [index]);
  const goTo = useCallback(
    (key: StepKey) => {
      // Only steps that are done (or the current one) can be opened by tapping
      const info = data?.steps.find(s => s.key === key);
      if (info && info.state !== 'todo') {
        setStep(key);
      }
    },
    [data],
  );

  const clinicalIssues = useMemo(() => (data ? clinicalErrors(data.schema, clinical) : {}), [data, clinical]);

  return {
    data,
    lookups,
    loading,
    error,
    saving,
    step,
    index,
    profile,
    setProfile,
    clinical,
    setClinicalValue,
    clinicalIssues,
    treatment,
    setTreatment,
    paymentDraft,
    setPaymentDraft,
    saveStep,
    run,
    reload: load,
    goBack,
    goTo,
    setData: apply,
  };
};
