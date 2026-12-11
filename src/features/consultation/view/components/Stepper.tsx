import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CheckIcon, IdCardIcon, ReceiptIcon, StethoscopeIcon, WalletIcon, BoxIcon } from '../../../../shared/icons/Icons';
import { StepInfo, StepKey } from '../../model/consultation.types';

const ICONS: Record<StepKey, typeof CheckIcon> = {
  profile: IdCardIcon,
  clinical: StethoscopeIcon,
  treatment: BoxIcon,
  payment: WalletIcon,
  terms: ReceiptIcon,
};

/** Five circles joined by a line: done = ticked, current = ringed, todo = grey. Tap a done step to go back to it. */
const Stepper = ({ steps, active, onPress }: { steps: StepInfo[]; active: StepKey; onPress: (k: StepKey) => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      {steps.map((s, i) => {
        const on = s.key === active;
        const done = s.state === 'done';
        const Icon = ICONS[s.key] ?? CheckIcon;
        return (
          <React.Fragment key={s.key}>
            {i > 0 ? <View style={[styles.line, (done || on || steps[i - 1].state === 'done') && styles.lineOn]} /> : null}
            <Pressable onPress={() => onPress(s.key)} disabled={s.state === 'todo'} accessibilityRole="button" accessibilityLabel={s.label} style={styles.item}>
              <View style={[styles.dot, done && styles.dotDone, on && styles.dotOn]}>
                {done && !on ? <CheckIcon color={colors.onPrimary} size={16} strokeWidth={3} /> : <Icon color={on ? colors.primary : colors.textSecondary} size={16} />}
              </View>
              <Text style={[styles.label, (on || done) && styles.labelOn]} numberOfLines={2}>
                {s.label}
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
    row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 10, paddingTop: 12, paddingBottom: 8, backgroundColor: c.surface },
    item: { width: 62, alignItems: 'center', gap: 5 },
    dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.mutedChip, borderWidth: 2, borderColor: 'transparent' },
    dotDone: { backgroundColor: c.primary },
    dotOn: { backgroundColor: c.surface, borderColor: c.primary },
    line: { flex: 1, height: 2, marginTop: 16, backgroundColor: c.mutedChip },
    lineOn: { backgroundColor: c.primary },
    label: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textAlign: 'center' },
    labelOn: { color: c.primary },
  });

export default memo(Stepper);
