import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { CheckIcon, UserIcon } from '../../../../shared/icons/Icons';
import { EmpStep, EmpStepKey } from '../../model/employeeForm';

interface Props {
  steps: readonly EmpStep[];
  step: EmpStepKey;
  /** Index of the last step that may be opened */
  reached: number;
  onStep: (key: EmpStepKey) => void;
}

/** The row of numbered steps at the top of a form */
const FormStepper = ({ steps, step, reached, onStep }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.stepper}>
      {steps.map((x, i) => {
        const on = x.key === step;
        const done = i <= reached && !on;
        const Icon = ICON_REGISTRY[x.icon] ?? UserIcon;
        return (
          <React.Fragment key={x.key}>
            {i > 0 ? <View style={[styles.line, i <= reached && styles.lineOn]} /> : null}
            <Pressable onPress={() => onStep(x.key)} disabled={i > reached} accessibilityRole="button" accessibilityLabel={x.label} style={styles.stepItem}>
              <View style={[styles.dot, done && styles.dotDone, on && styles.dotOn]}>
                {done ? <CheckIcon color={colors.onPrimary} size={16} strokeWidth={3} /> : <Icon color={on ? colors.primary : colors.textSecondary} size={16} />}
              </View>
              <Text style={[styles.stepLabel, (on || done) && styles.stepLabelOn]} numberOfLines={1}>
                {x.label}
              </Text>
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    stepper: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 10, paddingTop: 12, paddingBottom: 8, backgroundColor: c.surface },
    stepItem: { width: 58, alignItems: 'center', gap: 5 },
    dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip, borderWidth: 2, borderColor: 'transparent' },
    dotDone: { backgroundColor: c.primary },
    dotOn: { backgroundColor: c.surface, borderColor: c.primary },
    line: { flex: 1, height: 2, marginTop: 16, backgroundColor: c.mutedChip },
    lineOn: { backgroundColor: c.primary },
    stepLabel: { fontSize: 10.5, fontWeight: '700', color: c.textSecondary },
    stepLabelOn: { color: c.primary },
  });

export default memo(FormStepper);
