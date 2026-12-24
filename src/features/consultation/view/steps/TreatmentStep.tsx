import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { PickerSheet } from '../../../../shared/ui/PickerSheet';
import { PlusIcon, TrashIcon } from '../../../leads/view/components/leadIcons';
import { addDays, dateKey } from '../../../appointments/model/appointments';
import { ConsultationLookups, rupees, TreatmentData, TreatmentItem } from '../../model/consultation.types';
import { Card, DateBox, IconInput, Labeled, SectionTitle, SelectBox } from '../components/ui';

interface Props {
  treatment: TreatmentData;
  lookups: ConsultationLookups;
  onChange: (t: TreatmentData) => void;
  errors: Record<string, string>;
}

const QUICK_DAYS: { label: string; offset: number }[] = [
  { label: 'Today', offset: 0 },
  { label: 'Tomorrow', offset: 1 },
  { label: 'In 7 days', offset: 7 },
];

/** Step 3: which treatment(s), how many sittings, the gap between them, and the doctor's suggestion */
const TreatmentStep = ({ treatment, lookups, onChange, errors }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [picker, setPicker] = useState<number | null>(null);

  const patch = (i: number, p: Partial<TreatmentItem>) =>
    onChange({ ...treatment, items: treatment.items.map((it, idx) => (idx === i ? { ...it, ...p } : it)) });

  const pick = (i: number, id: string) => {
    const t = lookups.treatments.find(x => x.value === id);
    patch(i, { treatmentId: id, sittings: '1', gapDays: String(t?.defaultGapDays ?? 30) });
  };

  const add = () =>
    onChange({ ...treatment, items: [...treatment.items, { treatmentId: '', sittings: '1', gapDays: '30', startDate: dateKey(new Date()) }] });
  const remove = (i: number) => onChange({ ...treatment, items: treatment.items.filter((_, idx) => idx !== i) });

  const taken = (i: number) => new Set(treatment.items.filter((_, idx) => idx !== i).map(x => x.treatmentId));

  return (
    <View style={styles.wrap}>
      <SectionTitle
        icon="box"
        title="Treatment Details"
        right={
          <Pressable onPress={add} accessibilityRole="button" style={styles.addBtn}>
            <PlusIcon color={colors.primary} size={13} strokeWidth={2.6} />
            <Text style={styles.addText}>Add treatment</Text>
          </Pressable>
        }
      />

      {treatment.items.map((it, i) => {
        const t = lookups.treatments.find(x => x.value === it.treatmentId);
        return (
          <Card key={i}>
            {treatment.items.length > 1 ? (
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle}>Treatment {i + 1}</Text>
                <Pressable onPress={() => remove(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Remove treatment">
                  <TrashIcon color={colors.error} size={18} />
                </Pressable>
              </View>
            ) : null}

            <Labeled label="Treatment" required error={errors[`item${i}`]}>
              <SelectBox icon="box" value={t?.label ?? ''} placeholder="Select treatment" onPress={() => setPicker(i)} invalid={!!errors[`item${i}`]} />
            </Labeled>
            {lookups.treatments.length === 0 ? <Text style={styles.price}>No treatments are available. Check the treatment list on the server.</Text> : null}
            {t ? <Text style={styles.price}>{rupees(t.pricePerSitting)} per sitting · up to {t.maxSittings} sittings</Text> : null}

            <View style={styles.two}>
              <View style={styles.flex}>
                <Labeled label="Number of Sittings" required error={errors[`sittings${i}`]}>
                  <IconInput
                    icon="grid"
                    value={it.sittings}
                    onChangeText={s => patch(i, { sittings: s.replace(/\D/g, '') })}
                    keyboardType="number-pad"
                    maxLength={2}
                    invalid={!!errors[`sittings${i}`]}
                  />
                </Labeled>
              </View>
              <View style={styles.flex}>
                <Labeled label="Gap between sittings (days)">
                  <IconInput icon="calendar" value={it.gapDays} onChangeText={g => patch(i, { gapDays: g.replace(/\D/g, '') })} keyboardType="number-pad" maxLength={3} />
                </Labeled>
              </View>
            </View>

            <Labeled label="Start date" required error={errors[`start${i}`]}>
              <DateBox format="iso" title="Start date" value={it.startDate} onChange={d => patch(i, { startDate: d })} minDate={new Date()} invalid={!!errors[`start${i}`]} />
              <View style={styles.quick}>
                {QUICK_DAYS.map(q => {
                  const key = dateKey(addDays(new Date(), q.offset));
                  const on = it.startDate === key;
                  return (
                    <Pressable key={q.label} onPress={() => patch(i, { startDate: key })} accessibilityRole="button" style={[styles.quickChip, on && styles.quickChipOn]}>
                      <Text style={[styles.quickText, on && styles.quickTextOn]}>{q.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Labeled>
          </Card>
        );
      })}

      <SectionTitle icon="receipt" title="Doctor Suggestion" />
      <IconInput
        value={treatment.suggestion}
        onChangeText={s => onChange({ ...treatment, suggestion: s })}
        placeholder="Diagnosis, recommended plan, home care, precautions"
        multiline
      />

      {picker !== null ? (
        <PickerSheet
          visible
          title="Treatment"
          options={lookups.treatments.filter(t => !taken(picker).has(t.value)).map(t => ({ value: t.value, label: t.label }))}
          selected={treatment.items[picker]?.treatmentId ?? ''}
          onSelect={v => pick(picker, v)}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    wrap: { gap: 14 },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: c.primary, backgroundColor: c.primarySoft },
    addText: { fontSize: 12.5, fontWeight: '800', color: c.primary },
    cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    cardTitle: { fontSize: 13.5, fontWeight: '800', color: c.text },
    price: { fontSize: 12, color: c.textSecondary, marginTop: -6 },
    two: { flexDirection: 'row', gap: 12 },
    quick: { flexDirection: 'row', gap: 8, marginTop: 4 },
    quickChip: { paddingHorizontal: 12, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip },
    quickChipOn: { backgroundColor: c.primary },
    quickText: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
    quickTextOn: { color: c.onPrimary },
  });

export default memo(TreatmentStep);
