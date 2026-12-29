import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { getTint } from '../../../../shared/ui/tint';
import { CallDraft, LeadTemperature } from '../../model/callOutcome.types';
import { TEMPERATURES } from '../../model/callOutcome.utils';

interface Props {
  value: LeadTemperature;
  onChange: (part: Partial<CallDraft>) => void;
}

/** General / Cool / Hot: one is always chosen */
const LeadTemperaturePicker = ({ value, onChange }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.bar} accessibilityRole="radiogroup">
      {TEMPERATURES.map(t => {
        const on = t.key === value;
        const tint = getTint(colors, t.tint);
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange({ temperature: t.key })}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={t.label}
            style={({ pressed }) => [styles.item, on && { backgroundColor: tint.bg }, pressed && styles.pressed]}
          >
            <View style={[styles.dot, { backgroundColor: tint.fg }]} />
            <Text style={[styles.label, on && { color: tint.fg }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    bar: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    item: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44, borderRadius: 11 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    label: { fontSize: 14, fontWeight: '700', color: c.textSecondary },
    pressed: { opacity: 0.7 },
  });

export default memo(LeadTemperaturePicker);
