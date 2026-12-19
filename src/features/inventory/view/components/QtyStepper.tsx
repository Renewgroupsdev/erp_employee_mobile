import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';

interface Props {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  /** Colour of the number, e.g. red for damaged */
  color?: string;
  label?: string;
}

/** − 3 + quantity control. Buttons stop at min / max. */
const QtyStepper = ({ value, onChange, min = 0, max = 9999, disabled, color, label }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const dec = disabled || value <= min;
  const inc = disabled || value >= max;
  return (
    <View style={[styles.box, disabled && styles.off]}>
      <Pressable onPress={() => onChange(Math.max(min, value - 1))} disabled={dec} accessibilityRole="button" accessibilityLabel={label ? `Decrease ${label}` : 'Decrease'} hitSlop={4} style={[styles.btn, dec && styles.btnOff]}>
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <Text style={[styles.value, color ? { color } : null]}>{value}</Text>
      <Pressable onPress={() => onChange(Math.min(max, value + 1))} disabled={inc} accessibilityRole="button" accessibilityLabel={label ? `Increase ${label}` : 'Increase'} hitSlop={4} style={[styles.btn, inc && styles.btnOff]}>
        <Text style={styles.btnText}>+</Text>
      </Pressable>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    box: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    off: { opacity: 0.5 },
    btn: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
    btnOff: { opacity: 0.35 },
    btnText: { fontSize: 18, fontWeight: '800', color: c.primary },
    value: { minWidth: 30, textAlign: 'center', fontSize: 15, fontWeight: '800', color: c.text },
  });

export default memo(QtyStepper);
