import React, { memo, ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { GridIcon } from '../../../../shared/icons/Icons';
import { DatePickerSheet, dmyToIso, isoToDmy } from '../../../../shared/ui/DatePickerSheet';
import { ChevronDownIcon } from '../../../leads/view/components/leadIcons';
import { Option } from '../../model/consultation.types';

/** Section title with its icon ("Personal information", "Patient History" ...) */
export const SectionTitle = memo(({ icon, title, right }: { icon?: string; title: string; right?: ReactNode }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const Icon = (icon && ICON_REGISTRY[icon]) || GridIcon;
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionLeft}>
        <Icon color={colors.primary} size={16} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {right}
    </View>
  );
});

/** Label above a control, with the red star and the error under it */
export const Labeled = memo(
  ({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) => {
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.labeled}>
        {label ? (
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.star}> *</Text> : null}
          </Text>
        ) : null}
        {children}
        {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
    );
  },
);

/** Text box with a small icon on the left */
export const IconInput = memo(
  ({ icon, locked, invalid, style, ...rest }: TextInputProps & { icon?: string; locked?: boolean; invalid?: boolean }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const Icon = (icon && ICON_REGISTRY[icon]) || null;
    return (
      <View style={[styles.inputWrap, locked && styles.inputLocked, invalid && styles.inputInvalid, rest.multiline && styles.inputMulti]}>
        {Icon ? <Icon color={colors.textSecondary} size={16} /> : null}
        <TextInput
          placeholderTextColor={colors.placeholder}
          editable={!locked}
          style={[styles.input, rest.multiline && styles.inputTextMulti, style]}
          {...rest}
        />
      </View>
    );
  },
);

/** Dropdown look; the bottom sheet is opened by the parent */
export const SelectBox = memo(
  ({ value, placeholder, onPress, disabled, icon, invalid }: { value: string; placeholder: string; onPress: () => void; disabled?: boolean; icon?: string; invalid?: boolean }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const Icon = (icon && ICON_REGISTRY[icon]) || null;
    return (
      <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={[styles.inputWrap, disabled && styles.inputLocked, invalid && styles.inputInvalid]}>
        {Icon ? <Icon color={colors.textSecondary} size={16} /> : null}
        <Text style={[styles.selectText, !value && { color: colors.placeholder }]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <ChevronDownIcon color={colors.textSecondary} size={16} />
      </Pressable>
    );
  },
);

/**
 * Date field: tap -> calendar. `format` is how the value is stored in the form:
 * 'dmy' = DD-MM-YYYY (default), 'iso' = YYYY-MM-DD. Always shown as DD-MM-YYYY.
 */
export const DateBox = memo(
  ({ value, onChange, format = 'dmy', title, placeholder = 'Select date', minDate, maxDate, disabled, invalid, icon = 'calendar' }: {
    value: string;
    onChange: (v: string) => void;
    format?: 'dmy' | 'iso';
    title?: string;
    placeholder?: string;
    minDate?: Date;
    maxDate?: Date;
    disabled?: boolean;
    invalid?: boolean;
    icon?: string;
  }) => {
    const [open, setOpen] = useState(false);
    const dmy = format === 'iso' ? isoToDmy(value) : value;
    return (
      <>
        <SelectBox value={dmy} placeholder={placeholder} icon={icon} disabled={disabled} invalid={invalid} onPress={() => setOpen(true)} />
        <DatePickerSheet
          visible={open}
          title={title}
          value={dmy}
          minDate={minDate}
          maxDate={maxDate}
          onSelect={v => onChange(format === 'iso' ? dmyToIso(v) : v)}
          onClose={() => setOpen(false)}
        />
      </>
    );
  },
);

/** Pill buttons; `multiple` allows several answers */
export const Chips = memo(
  ({ options, selected, onChange, multiple }: { options: Option[]; selected: string[]; onChange: (next: string[]) => void; multiple?: boolean }) => {
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.chips}>
        {options.map(o => {
          const on = selected.includes(o.value);
          return (
            <Pressable
              key={o.value}
              disabled={o.disabled}
              onPress={() => onChange(multiple ? (on ? selected.filter(x => x !== o.value) : [...selected, o.value]) : [o.value])}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: o.disabled }}
              style={[styles.chip, on && styles.chipOn, o.disabled && styles.chipOff]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  },
);

/** Row with a switch-like toggle */
export const ToggleRow = memo(
  ({ value, onChange, title, right, disabled }: { value: boolean; onChange: (v: boolean) => void; title: string; right?: string; disabled?: boolean }) => {
    const styles = useThemedStyles(makeStyles);
    return (
      <Pressable onPress={() => onChange(!value)} disabled={disabled} accessibilityRole="switch" accessibilityState={{ checked: value, disabled }} style={styles.toggleRow}>
        <View style={[styles.track, value && styles.trackOn]}>
          <View style={[styles.thumb, value && styles.thumbOn]} />
        </View>
        <Text style={styles.toggleTitle}>{title}</Text>
        {right ? <Text style={styles.toggleRight}>{right}</Text> : null}
      </Pressable>
    );
  },
);

/** Two big choice cards (e.g. "Go ahead with treatment" / "Consultation fee only") */
export const ChoiceCard = memo(
  ({ icon, title, sub, on, onPress }: { icon: string; title: string; sub: string; on: boolean; onPress: () => void }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    const Icon = ICON_REGISTRY[icon] ?? GridIcon;
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.choice, on && styles.choiceOn]}>
        <View style={[styles.choiceIcon, on && styles.choiceIconOn]}>
          <Icon color={on ? colors.onPrimary : colors.primary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.choiceTitle}>{title}</Text>
          <Text style={styles.choiceSub}>{sub}</Text>
        </View>
      </Pressable>
    );
  },
);

export const Card = ({ children }: { children: ReactNode }) => {
  const styles = useThemedStyles(makeStyles);
  return <View style={styles.card}>{children}</View>;
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
    sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { fontSize: 14.5, fontWeight: '800', color: c.primary },
    labeled: { gap: 6 },
    label: { fontSize: 12.5, fontWeight: '700', color: c.text },
    star: { color: c.error },
    error: { fontSize: 12, color: c.error },
    hint: { fontSize: 12, color: c.textSecondary },
    inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    inputLocked: { opacity: 0.6, backgroundColor: c.mutedChip },
    inputInvalid: { borderColor: c.error },
    inputMulti: { alignItems: 'flex-start', minHeight: 90, paddingTop: 10 },
    input: { flex: 1, fontSize: 14.5, color: c.text, paddingVertical: 0 },
    inputTextMulti: { textAlignVertical: 'top', minHeight: 70 },
    selectText: { flex: 1, fontSize: 14.5, color: c.text },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 14, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.inputBorder },
    chipOn: { backgroundColor: c.primarySoft, borderColor: c.primary },
    chipOff: { opacity: 0.45 },
    chipText: { fontSize: 13, fontWeight: '700', color: c.text },
    chipTextOn: { color: c.primarySoftText },
    toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    track: { width: 40, height: 22, borderRadius: 11, backgroundColor: c.mutedChip, justifyContent: 'center', paddingHorizontal: 2 },
    trackOn: { backgroundColor: c.primary },
    thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: c.surface },
    thumbOn: { alignSelf: 'flex-end' },
    toggleTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    toggleRight: { flex: 1, textAlign: 'right', fontSize: 11.5, color: c.textSecondary },
    choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.border },
    choiceOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    choiceIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    choiceIconOn: { backgroundColor: c.primary },
    choiceTitle: { fontSize: 13.5, fontWeight: '800', color: c.text },
    choiceSub: { fontSize: 11.5, color: c.textSecondary, marginTop: 1 },
    card: { padding: 14, gap: 12, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
  });
