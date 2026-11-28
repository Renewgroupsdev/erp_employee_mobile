import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import useAppTheme from '../../core/theme/useAppTheme';
import { CheckIcon } from '../icons/Icons';

interface Props {
  checked: boolean;
  onToggle: () => void;
  label?: string;
  disabled?: boolean;
}

const RememberCheckbox = ({
  checked,
  onToggle,
  label = 'Remember me',
  disabled = false,
}: Props) => {
  const colors = useAppTheme();

  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      hitSlop={6}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.box,
          checked
            ? {
                backgroundColor: colors.buttonBackground,
                borderColor: colors.buttonBackground,
              }
            : {
                backgroundColor: colors.inputBackground,
                borderColor: colors.inputBorder,
              },
        ]}
      >
        {checked && (
          <CheckIcon size={14} strokeWidth={3} color={colors.buttonText} />
        )}
      </View>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
  },
});

export default memo(RememberCheckbox);