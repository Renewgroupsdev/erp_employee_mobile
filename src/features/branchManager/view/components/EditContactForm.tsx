import React, { memo } from 'react';
import { KeyboardTypeOptions, StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useAppTheme from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { AppButton } from '../../../../shared/components';
import { EditableContact } from '../../model/branchManager.types';
import { ContactErrors } from '../../model/branchManager.utils';

interface Props {
  draft: EditableContact;
  errors: ContactErrors;
  onChange: (field: keyof EditableContact, value: string) => void;
  onSave: () => void;
}

const FIELDS: { key: keyof EditableContact; label: string; keyboard: KeyboardTypeOptions }[] = [
  { key: 'phone', label: 'Mobile', keyboard: 'phone-pad' },
  { key: 'email', label: 'Email', keyboard: 'email-address' },
  { key: 'extension', label: 'Office extension', keyboard: 'default' },
];

const EditContactForm = ({ draft, errors, onChange, onSave }: Props) => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);

  return (
    <View>
      {FIELDS.map(field => {
        const error = errors[field.key];
        return (
          <View key={field.key} style={styles.field}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              value={draft[field.key]}
              onChangeText={value => onChange(field.key, value)}
              keyboardType={field.keyboard}
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={field.label}
              style={[styles.input, !!error && styles.inputError]}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}
          </View>
        );
      })}

      <AppButton title="Save changes" onPress={onSave} style={styles.save} />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    field: { marginBottom: 14 },
    label: { fontSize: 13, color: c.textSecondary, marginBottom: 6 },
    input: {
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.inputBorder,
      backgroundColor: c.inputBackground,
      paddingHorizontal: 14,
      fontSize: 15,
      color: c.text,
    },
    inputError: { borderColor: c.error },
    error: { fontSize: 12, color: c.error, marginTop: 4 },
    save: { marginTop: 6 },
  });

export default memo(EditContactForm);
