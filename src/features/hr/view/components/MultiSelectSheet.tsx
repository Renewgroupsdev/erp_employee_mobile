import React, { memo, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CheckIcon } from '../../../../shared/icons/Icons';
import { Opt } from '../../model/employeeForm';

interface Props {
  visible: boolean;
  title: string;
  options: Opt[];
  selected: string[];
  onChange: (next: string[]) => void;
  onClose: () => void;
}

/** Bottom sheet: search + "Select all" + tick several rows (branches / franchises) */
const MultiSelectSheet = ({ visible, title, options, selected, onChange, onClose }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [q, setQ] = useState('');
  const shown = useMemo(() => options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())), [options, q]);
  const all = options.length > 0 && selected.length === options.length;
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]);

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.title}>{title}</Text>
        <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={colors.placeholder} style={styles.search} autoCorrect={false} />
        <Pressable onPress={() => onChange(all ? [] : options.map(o => o.value))} accessibilityRole="button" style={styles.row}>
          <View style={[styles.box, all && styles.boxOn]}>{all ? <CheckIcon color={colors.onPrimary} size={14} strokeWidth={3} /> : null}</View>
          <Text style={styles.all}>Select all</Text>
        </Pressable>
        <FlatList
          data={shown}
          keyExtractor={o => o.value}
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const on = selected.includes(item.value);
            return (
              <Pressable onPress={() => toggle(item.value)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={styles.row}>
                <View style={[styles.box, on && styles.boxOn]}>{on ? <CheckIcon color={colors.onPrimary} size={14} strokeWidth={3} /> : null}</View>
                <Text style={styles.text}>{item.label}</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={<Text style={styles.empty}>Nothing found</Text>}
        />
        <Pressable onPress={onClose} accessibilityRole="button" style={styles.done}>
          <Text style={styles.doneText}>Done{selected.length ? ` (${selected.length})` : ''}</Text>
        </Pressable>
      </SafeAreaView>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: c.overlay },
    sheet: { backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '80%', paddingBottom: 8 },
    grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginTop: 10 },
    title: { fontSize: 16, fontWeight: '800', color: c.text, paddingHorizontal: 20, paddingVertical: 12 },
    search: { marginHorizontal: 16, minHeight: 42, borderRadius: 12, paddingHorizontal: 12, color: c.text, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    list: { flexGrow: 0, maxHeight: 320 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, minHeight: 48 },
    box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: c.inputBorder, alignItems: 'center', justifyContent: 'center' },
    boxOn: { backgroundColor: c.primary, borderColor: c.primary },
    all: { fontSize: 14.5, fontWeight: '800', color: c.text },
    text: { flex: 1, fontSize: 14.5, color: c.text },
    empty: { textAlign: 'center', color: c.textSecondary, padding: 20 },
    done: { margin: 16, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    doneText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
  });

export default memo(MultiSelectSheet);
