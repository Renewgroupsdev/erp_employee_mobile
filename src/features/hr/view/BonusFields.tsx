import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { Field, PickerSheet } from '../../../shared/ui/PickerSheet';
import { BONUS_TYPES, BonusValues, monthLabel, payMonths } from '../model/appraisalForm';
import { formatRupees } from '../model/hr';
import { InputBox, SelectBox } from './HrFormParts';

interface Props {
  values: BonusValues;
  onChange: (values: BonusValues) => void;
  gross?: number;
  error?: string;
  /** Inside the appraisal form: type dropdown, amount and month only */
  compact?: boolean;
}

/** Bonus type, amount, payroll month; the full form also has type cards, quick picks and reason */
const BonusFields = ({ values, onChange, gross, error, compact }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [months] = useState(payMonths);
  const [picker, setPicker] = useState(false);
  const [typePicker, setTypePicker] = useState(false);
  const setType = (type: string) => onChange({ ...values, type, reason: `${type} bonus` });

  return (
    <>
      <Field label="Bonus Type">
        {compact ? (
          <SelectBox icon="box" text={values.type} placeholder="Select type" onPress={() => setTypePicker(true)} />
        ) : (
        <View style={styles.types}>
          {BONUS_TYPES.map(t => {
            const on = t.value === values.type;
            const Icon = ICON_REGISTRY[t.icon];
            return (
              <Pressable key={t.value} onPress={() => setType(t.value)} style={[styles.type, on && styles.typeOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Icon color={colors.link} size={18} />
                <Text style={styles.typeName}>{t.value}</Text>
                <Text style={styles.typeHint}>{t.hint}</Text>
              </Pressable>
            );
          })}
        </View>
        )}
      </Field>
      <Field label="Amount (₹)" required error={error}>
        <InputBox icon="wallet" value={values.amount} onChangeText={v => onChange({ ...values, amount: v.replace(/[^0-9]/g, '') })} placeholder="Amount (₹)" keyboardType="number-pad" />
      </Field>
      {gross && !compact ? (
        <View style={styles.quick}>
          <Text style={styles.typeHint}>Quick pick of monthly gross {formatRupees(gross)}</Text>
          <View style={styles.types}>
            {[25, 50, 100].map(p => {
              const amount = Math.round((gross * p) / 100);
              return (
                <Pressable key={p} onPress={() => onChange({ ...values, amount: String(amount) })} style={styles.chip} accessibilityRole="button">
                  <Text style={styles.chipText}>{p}% · {formatRupees(amount)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <Field label="Paid with payroll of">
        <SelectBox icon="calendar" text={monthLabel(values.payMonth)} placeholder="Select month" onPress={() => setPicker(true)} />
      </Field>
      {compact ? null : (
        <Field label="Reason">
          <InputBox icon="receipt" value={values.reason} onChangeText={v => onChange({ ...values, reason: v })} placeholder="Reason" />
        </Field>
      )}
      <PickerSheet visible={typePicker} title="Bonus Type" options={BONUS_TYPES.map(t => ({ value: t.value, label: t.value }))} selected={values.type} onSelect={v => { setType(v); setTypePicker(false); }} onClose={() => setTypePicker(false)} />
      <PickerSheet visible={picker} title="Paid with payroll of" options={months} selected={values.payMonth} onSelect={v => { onChange({ ...values, payMonth: v }); setPicker(false); }} onClose={() => setPicker(false)} />
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    type: { width: '48%', padding: 12, gap: 3, borderRadius: 14, borderWidth: 1, borderColor: c.border },
    typeOn: { borderWidth: 2, borderColor: c.primary, backgroundColor: c.primarySoft },
    typeName: { fontSize: 14, fontWeight: '800', color: c.text },
    typeHint: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    quick: { gap: 8 },
    chip: { paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1, borderColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    chipText: { fontSize: 12, fontWeight: '800', color: c.link },
  });

export default BonusFields;
