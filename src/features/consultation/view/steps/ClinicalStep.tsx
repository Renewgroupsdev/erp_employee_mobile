import React, { memo, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { PickerSheet } from '../../../../shared/ui/PickerSheet';
import { ClinicalValues, FieldValue, SchemaField, SchemaSection } from '../../model/consultation.types';
import { matches } from '../../viewmodel/useConsultation';
import { Chips, IconInput, Labeled, SectionTitle, SelectBox } from '../components/ui';

interface Props {
  schema: SchemaSection[];
  values: ClinicalValues;
  onChange: (key: string, value: FieldValue) => void;
  errors: Record<string, string>;
  showErrors: boolean;
}

const asList = (v: FieldValue | undefined): string[] => (Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : []);
const asText = (v: FieldValue | undefined): string => (typeof v === 'string' ? v : '');
const asGroup = (v: FieldValue | undefined): Record<string, string> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {};

/**
 * Step 2: the whole form is drawn from the server's schema (sections -> fields), so a different
 * service category or gender can show different questions without an app update.
 */
const ClinicalStep = ({ schema, values, onChange, errors, showErrors }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const [picker, setPicker] = useState<SchemaField | null>(null);

  const optionsOf = (f: SchemaField) => {
    if (!f.dependsOn) {
      return f.options;
    }
    const parent = asText(values[f.dependsOn]);
    return f.options.filter(o => o.parent === parent);
  };

  const sheet = useMemo(
    () => (picker ? { title: picker.label, options: optionsOf(picker), selected: asText(values[picker.key]) } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picker, values],
  );

  const setSelect = (f: SchemaField, v: string) => {
    onChange(f.key, v);
    // A dependent dropdown is cleared when its parent changes
    schema.forEach(s => s.fields.forEach(x => x.dependsOn === f.key && onChange(x.key, '')));
  };

  const renderField = (f: SchemaField) => {
    const err = showErrors ? errors[f.key] : '';
    const v = values[f.key];
    let control: React.ReactNode = null;

    switch (f.type) {
      case 'chips': {
        const picked = asList(v);
        control = (
          <>
            <Chips options={f.options} selected={picked} multiple={f.multiple} onChange={next => onChange(f.key, f.multiple ? next : next[0] ?? '')} />
            {f.describeOn.some(x => picked.includes(x)) ? (
              <IconInput
                icon="edit"
                value={asText(values[`${f.key}Note`])}
                onChangeText={t => onChange(`${f.key}Note`, t)}
                placeholder="Describe"
                invalid={showErrors && !!errors[`${f.key}Note`]}
              />
            ) : null}
          </>
        );
        break;
      }
      case 'select': {
        const parentEmpty = !!f.dependsOn && !asText(values[f.dependsOn]);
        const list = optionsOf(f);
        control = (
          <SelectBox
            value={list.find(o => o.value === asText(v))?.label ?? ''}
            placeholder={parentEmpty ? f.hint || 'Choose the previous field first' : f.placeholder || 'Select'}
            onPress={() => setPicker(f)}
            disabled={parentEmpty || list.length === 0}
            invalid={!!err}
          />
        );
        break;
      }
      case 'number_group': {
        const g = asGroup(v);
        control = (
          <View style={styles.group}>
            {f.parts.map(p => (
              <View key={p.key} style={styles.groupItem}>
                <Text style={styles.groupLabel}>{p.label}</Text>
                <IconInput
                  value={g[p.key] ?? ''}
                  onChangeText={t => onChange(f.key, { ...g, [p.key]: t.replace(/\D/g, '') })}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="0"
                />
                {f.suffix ? <Text style={styles.suffix}>{f.suffix}</Text> : null}
              </View>
            ))}
          </View>
        );
        break;
      }
      case 'grade':
        control = (
          <View style={styles.grid}>
            {f.options.map(o => {
              const on = asText(v) === o.value;
              return (
                <Pressable key={o.value} onPress={() => onChange(f.key, o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.grade, on && styles.gradeOn]}>
                  {o.imageUrl ? <Image source={{ uri: o.imageUrl }} style={styles.gradeImg} resizeMode="contain" /> : null}
                  <View style={styles.gradeLabelRow}>
                    <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                    <Text style={styles.gradeText} numberOfLines={2}>{o.label}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        );
        break;
      case 'textarea':
        control = <IconInput value={asText(v)} onChangeText={t => onChange(f.key, t)} placeholder={f.placeholder} multiline invalid={!!err} />;
        break;
      case 'number':
        control = (
          <IconInput
            value={asText(v)}
            onChangeText={t => onChange(f.key, t.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            placeholder={f.placeholder}
            invalid={!!err}
          />
        );
        break;
      default:
        control = <IconInput value={asText(v)} onChangeText={t => onChange(f.key, t)} placeholder={f.placeholder} invalid={!!err} />;
    }

    return (
      <View key={f.key} style={f.half ? styles.half : styles.full}>
        <Labeled label={f.label} required={f.required} error={err} hint={f.type === 'select' ? undefined : f.hint}>
          {control}
        </Labeled>
      </View>
    );
  };

  return (
    <View style={styles.wrap}>
      {schema.length === 0 ? <Text style={styles.empty}>No clinical questions were sent by the server. Pull back and reopen, or contact support.</Text> : null}
      {schema
        .filter(s => matches(s.visibleWhen, values))
        .map(s => (
          <View key={s.key} style={styles.section}>
            <SectionTitle icon={s.icon} title={s.title} />
            <View style={styles.fields}>{s.fields.filter(f => matches(f.visibleWhen, values)).map(renderField)}</View>
          </View>
        ))}

      {sheet && picker ? (
        <PickerSheet visible title={sheet.title} options={sheet.options} selected={sheet.selected} onSelect={v => setSelect(picker, v)} onClose={() => setPicker(null)} />
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: 18 },
    empty: { fontSize: 13, color: c.textSecondary, textAlign: 'center', paddingVertical: 24 },
    section: { gap: 12 },
    fields: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 14 },
    full: { width: '100%' },
    half: { width: '47.5%', flexGrow: 1 },
    group: { flexDirection: 'row', gap: 10 },
    groupItem: { flex: 1, gap: 4 },
    groupLabel: { fontSize: 12, color: c.textSecondary },
    suffix: { fontSize: 11.5, color: c.textSecondary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    grade: { width: '47.5%', flexGrow: 1, padding: 8, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', gap: 6 },
    gradeOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    gradeImg: { width: '100%', height: 70 },
    gradeLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    gradeText: { flexShrink: 1, fontSize: 12, fontWeight: '700', color: c.text },
    radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: c.textSecondary, alignItems: 'center', justifyContent: 'center' },
    radioOn: { borderColor: c.primary },
    radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary },
  });

export default memo(ClinicalStep);
