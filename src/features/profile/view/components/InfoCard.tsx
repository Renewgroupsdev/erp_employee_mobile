import React, { ComponentType, memo, useState } from 'react';
import { KeyboardTypeOptions, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useAppTheme from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { IconProps } from '../../../../shared/icons/Icons';
import { DatePickerSheet, dmyToIso, isoToDmy } from '../../../../shared/ui/DatePickerSheet';
import { EditableKey, ProfileDraft, ProfileErrors } from '../../model/profileModel';

export interface InfoRow {
  label: string;
  value: string;
  /** Set = this row becomes an input while editing */
  field?: EditableKey;
  keyboard?: KeyboardTypeOptions;
  placeholder?: string;
  multiline?: boolean;
  /** Calendar picker instead of typing (the draft keeps YYYY-MM-DD) */
  date?: boolean;
}

interface Props {
  title: string;
  Icon: ComponentType<IconProps>;
  rows: InfoRow[];
  editing: boolean;
  draft: ProfileDraft;
  errors: ProfileErrors;
  onChange: (key: EditableKey, value: string) => void;
}

/** One section card: label/value rows, or inputs for editable rows in edit mode. */
const InfoCard = ({ title, Icon, rows, editing, draft, errors, onChange }: Props) => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);
  const [dateRow, setDateRow] = useState<InfoRow | null>(null);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTile}>
          <Icon color={colors.primarySoftText} size={16} strokeWidth={2} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>

      {rows.map((row, i) => {
        const isInput = editing && !!row.field;
        const error = row.field ? errors[row.field] : undefined;
        const last = i === rows.length - 1;

        return (
          <View key={row.label} style={[styles.row, !last && styles.rowDivider]}>
            <Text style={styles.label}>{row.label}</Text>
            {isInput && row.field ? (
              <>
                {row.date ? (
                  <Pressable onPress={() => setDateRow(row)} accessibilityRole="button" accessibilityLabel={row.label} style={[styles.input, styles.dateInput, !!error && styles.inputError]}>
                    <Text style={[styles.dateText, !draft[row.field] && styles.datePlaceholder]}>{isoToDmy(draft[row.field]) || row.placeholder || 'Select date'}</Text>
                  </Pressable>
                ) : (
                <TextInput
                  value={draft[row.field]}
                  onChangeText={v => onChange(row.field as EditableKey, v)}
                  keyboardType={row.keyboard}
                  placeholder={row.placeholder ?? row.label}
                  placeholderTextColor={colors.placeholder}
                  multiline={row.multiline}
                  autoCapitalize={row.keyboard === 'email-address' ? 'none' : 'sentences'}
                  autoCorrect={false}
                  accessibilityLabel={row.label}
                  style={[styles.input, row.multiline && styles.inputMulti, !!error && styles.inputError]}
                />
                )}
                {!!error && <Text style={styles.error}>{error}</Text>}
              </>
            ) : (
              <Text style={styles.value}>{row.value}</Text>
            )}
          </View>
        );
      })}
      <DatePickerSheet
        visible={!!dateRow}
        title={dateRow?.label}
        value={dateRow?.field ? isoToDmy(draft[dateRow.field]) : ''}
        maxDate={new Date()}
        onSelect={v => dateRow?.field && onChange(dateRow.field, dmyToIso(v))}
        onClose={() => setDateRow(null)}
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 4,
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
    iconTile: {
      width: 30,
      height: 30,
      borderRadius: 10,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { fontSize: 15, fontWeight: '700', color: c.text },
    row: { paddingVertical: 11, gap: 4 },
    rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    label: { fontSize: 12, color: c.textSecondary, fontWeight: '500' },
    value: { fontSize: 15, color: c.text, fontWeight: '500' },
    input: {
      minHeight: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.inputBorder,
      backgroundColor: c.inputBackground,
      paddingHorizontal: 14,
      fontSize: 15,
      color: c.text,
    },
    dateText: { fontSize: 15, color: c.text },
    datePlaceholder: { color: c.placeholder },
    dateInput: { justifyContent: 'center' },
    inputMulti: { minHeight: 72, paddingTop: 12, textAlignVertical: 'top' },
    inputError: { borderColor: c.error },
    error: { fontSize: 12, color: c.error },
  });

export default memo(InfoCard);
