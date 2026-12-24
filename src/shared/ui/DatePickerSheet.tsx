import React, { memo, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../core/theme/colors';
import useThemedStyles from '../../core/theme/useThemedStyles';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const pad = (n: number) => String(n).padStart(2, '0');
/** Date -> DD-MM-YYYY */
export const formatDmy = (d: Date) => `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
/** DD-MM-YYYY -> Date (null when it is not a real date) */
export const parseDmy = (s: string): Date | null => {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  if (!m) {
    return null;
  }
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getFullYear() === Number(m[3]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[1]) ? d : null;
};
/** "2026-12-25" (or a longer ISO string) -> "25-12-2026", '' when empty / not a date */
export const isoToDmy = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}` : '');
/** "25-12-2026" -> "2026-12-25", '' when it is not a real date */
export const dmyToIso = (s: string) => {
  const d = parseDmy(s);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '';
};
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

interface Props {
  visible: boolean;
  title?: string;
  /** Selected date as DD-MM-YYYY ('' = none) */
  value: string;
  /** Earliest / latest pickable date (the rest is greyed out) */
  minDate?: Date;
  maxDate?: Date;
  onSelect: (dmy: string) => void;
  onClose: () => void;
}

/**
 * Month calendar in a bottom sheet (plain JS: no native date picker package, same on Android and iOS).
 * Returns the chosen day as DD-MM-YYYY.
 */
export const DatePickerSheet = memo(({ visible, title = 'Select date', value, minDate, maxDate, onSelect, onClose }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const today = useMemo(() => startOfDay(new Date()), []);
  const selected = parseDmy(value);
  const [yearMode, setYearMode] = useState(false);
  const [month, setMonth] = useState(() => new Date((selected ?? today).getFullYear(), (selected ?? today).getMonth(), 1));

  // Open on the selected month (or this month) each time
  useEffect(() => {
    if (visible) {
      const base = parseDmy(value) ?? today;
      setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
      setYearMode(false);
    }
  }, [visible, value, today]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month]);

  const years = useMemo(() => {
    const from = minDate ? minDate.getFullYear() : today.getFullYear() - 100;
    const to = maxDate ? maxDate.getFullYear() : today.getFullYear() + 15;
    return Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => from + i);
  }, [minDate, maxDate, today]);
  const disabled = (d: Date) => (!!minDate && d < startOfDay(minDate)) || (!!maxDate && d > startOfDay(maxDate));
  const shift = (n: number) => setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const pick = (d: Date) => {
    onSelect(formatDmy(d));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.title}>{title}</Text>

        <View style={styles.monthRow}>
          <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.nav}><Text style={styles.navText}>‹</Text></Pressable>
          <Pressable onPress={() => setYearMode(v => !v)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Choose year">
            <Text style={styles.month}>{MONTHS[month.getMonth()]} {month.getFullYear()} {yearMode ? '▴' : '▾'}</Text>
          </Pressable>
          <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next month" style={styles.nav}><Text style={styles.navText}>›</Text></Pressable>
        </View>

        {yearMode ? (
          <ScrollView style={styles.yearScroll} contentContainerStyle={styles.yearGrid} showsVerticalScrollIndicator={false}
            ref={r => {
              const i = years.indexOf(month.getFullYear());
              if (r && i > 0) {
                setTimeout(() => r.scrollTo({ y: Math.floor(i / 4) * 48, animated: false }), 0);
              }
            }}
          >
            {years.map(y => {
              const on = y === month.getFullYear();
              return (
                <Pressable key={y} onPress={() => { setMonth(m => new Date(y, m.getMonth(), 1)); setYearMode(false); }} accessibilityRole="button" style={[styles.year, on && styles.dayOn]}>
                  <Text style={[styles.dayText, on && styles.dayTextOn]}>{y}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <>
        <View style={styles.week}>
          {DAYS.map(d => (
            <Text key={d} style={styles.weekDay}>{d}</Text>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map((d, i) => {
            if (!d) {
              return <View key={`e${i}`} style={styles.cell} />;
            }
            const on = !!selected && sameDay(d, selected);
            const off = disabled(d);
            const isToday = sameDay(d, today);
            return (
              <Pressable key={i} onPress={() => pick(d)} disabled={off} accessibilityRole="button" accessibilityState={{ selected: on, disabled: off }} accessibilityLabel={formatDmy(d)} style={styles.cell}>
                <View style={[styles.day, isToday && styles.dayToday, on && styles.dayOn]}>
                  <Text style={[styles.dayText, off && styles.dayOff, on && styles.dayTextOn]}>{d.getDate()}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
          </>
        )}

        <View style={styles.footer}>
          <Pressable onPress={() => !disabled(today) && pick(today)} disabled={disabled(today)} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.link, disabled(today) && styles.dayOff]}>Today</Text>
          </Pressable>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}><Text style={styles.linkMuted}>Cancel</Text></Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: c.overlay },
    sheet: { backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingBottom: 12 },
    grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 8, backgroundColor: c.border },
    title: { fontSize: 16, fontWeight: '800', color: c.text, paddingVertical: 12 },
    monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    nav: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    navText: { fontSize: 22, fontWeight: '800', color: c.primary, marginTop: -2 },
    month: { fontSize: 15.5, fontWeight: '800', color: c.text },
    week: { flexDirection: 'row' },
    weekDay: { width: '14.2857%', textAlign: 'center', fontSize: 12, fontWeight: '700', color: c.textSecondary, paddingVertical: 6 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: '14.2857%', height: 44, alignItems: 'center', justifyContent: 'center' },
    day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    dayToday: { borderWidth: 1.5, borderColor: c.primary },
    dayOn: { backgroundColor: c.primary, borderColor: c.primary },
    dayText: { fontSize: 14, fontWeight: '700', color: c.text },
    dayTextOn: { color: c.onPrimary },
    dayOff: { color: c.textSecondary, opacity: 0.4 },
    yearScroll: { height: 280 },
    yearGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
    year: { width: '25%', height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    footer: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, paddingHorizontal: 4 },
    link: { fontSize: 14, fontWeight: '800', color: c.primary },
    linkMuted: { fontSize: 14, fontWeight: '700', color: c.textSecondary },
  });
