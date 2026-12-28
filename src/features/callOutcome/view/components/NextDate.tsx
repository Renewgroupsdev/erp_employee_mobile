import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CalendarIcon, ClockIcon } from '../../../../shared/icons/Icons';
import { DatePickerSheet, formatDmy } from '../../../../shared/ui/DatePickerSheet';
import { PickerSheet } from '../../../../shared/ui/PickerSheet';
import { CallDraft } from '../../model/callOutcome.types';
import { TIME_OPTIONS, timeLabel } from '../../model/callOutcome.utils';

interface Props {
  date: string;
  time: string;
  onChange: (part: Partial<CallDraft>) => void;
}

const inHours = (hours: number) => {
  const d = new Date(Date.now() + hours * 3600000);
  return { date: formatDmy(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
};
const tomorrow = () => {
  const d = new Date();
  return { date: formatDmy(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), time: '10:00' };
};
const QUICK = [
  { label: 'In 1 hour', get: () => inHours(1) },
  { label: 'In 3 hours', get: () => inHours(3) },
  { label: 'Tomorrow 10 AM', get: tomorrow },
];

/** Date and time of the next contact: quick choices, or a calendar and a time list */
const NextDate = ({ date, time, onChange }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [sheet, setSheet] = useState<'date' | 'time' | null>(null);
  const close = () => setSheet(null);

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        {QUICK.map(q => (
          <Pressable key={q.label} onPress={() => onChange(q.get())} accessibilityRole="button" style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
            <Text style={styles.chipText}>{q.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Pressable onPress={() => setSheet('date')} accessibilityRole="button" accessibilityLabel={`Date: ${date || 'not chosen'}`} style={styles.field}>
          <CalendarIcon color={colors.primary} size={18} />
          <Text style={[styles.value, !date && styles.empty]}>{date || 'Date'}</Text>
        </Pressable>
        <Pressable onPress={() => setSheet('time')} accessibilityRole="button" accessibilityLabel={`Time: ${time ? timeLabel(time) : 'not chosen'}`} style={styles.field}>
          <ClockIcon color={colors.primary} size={18} />
          <Text style={[styles.value, !time && styles.empty]}>{time ? timeLabel(time) : 'Time'}</Text>
        </Pressable>
      </View>
      <DatePickerSheet visible={sheet === 'date'} value={date} minDate={new Date()} onSelect={v => onChange({ date: v })} onClose={close} />
      <PickerSheet visible={sheet === 'time'} title="Select time" options={TIME_OPTIONS} selected={time} onSelect={v => onChange({ time: v })} onClose={close} />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    box: { gap: 10 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 19, backgroundColor: c.primarySoft },
    chipText: { fontSize: 13, fontWeight: '700', color: c.primarySoftText },
    field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    value: { fontSize: 15, fontWeight: '700', color: c.text },
    empty: { fontWeight: '400', color: c.placeholder },
    pressed: { opacity: 0.7 },
  });

export default memo(NextDate);
