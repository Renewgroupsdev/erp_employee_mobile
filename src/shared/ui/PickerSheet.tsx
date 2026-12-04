import React, { memo, ReactNode } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { CheckIcon } from '../icons/Icons';

export interface PickerOption {
  value: string;
  label: string;
}

interface SheetProps {
  visible: boolean;
  title: string;
  options: readonly PickerOption[];
  selected: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

/**
 * Bottom sheet with a list to pick one value from.
 * Built on Modal + FlatList (no native <Picker>), so it looks and works the same on iOS and Android.
 */
export const PickerSheet = memo(({ visible, title, options, selected, onSelect, onClose }: SheetProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.title}>{title}</Text>
        <FlatList
          data={options}
          keyExtractor={o => o.value || '__all'}
          style={styles.list}
          renderItem={({ item }) => {
            const active = item.value === selected;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [styles.row, (active || pressed) && styles.rowActive]}
              >
                <Text style={[styles.rowText, active && styles.rowTextActive]}>{item.label}</Text>
                {active ? <CheckIcon color={colors.primary} size={18} /> : null}
              </Pressable>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
});

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

/** Label + control + error text, used by every field of the form */
export const Field = memo(({ label, required, error, children }: FieldProps) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.star}> *</Text> : null}
      </Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: c.overlay },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      maxHeight: '70%',
      paddingBottom: 8,
    },
    grab: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.border,
      marginTop: 10,
    },
    title: { fontSize: 16, fontWeight: '800', color: c.text, paddingHorizontal: 20, paddingVertical: 14 },
    list: { flexGrow: 0 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 48,
      paddingHorizontal: 20,
    },
    rowActive: { backgroundColor: c.primarySoft },
    rowText: { fontSize: 15, color: c.text },
    rowTextActive: { color: c.primarySoftText, fontWeight: '700' },
    field: { gap: 6 },
    label: { fontSize: 13, fontWeight: '700', color: c.text },
    star: { color: c.error },
    error: { fontSize: 12, color: c.error },
  });
