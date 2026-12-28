import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CalendarIcon, CheckIcon, CloseIcon, PhoneIcon, RefreshIcon } from '../../../../shared/icons/Icons';
import { ClipboardIcon } from '../../../leads/view/components/leadIcons';
import { CallOutcomeOption, OutcomeIcon } from '../../model/callOutcome.types';

const ICONS: Record<OutcomeIcon, typeof PhoneIcon> = {
  follow_up: RefreshIcon,
  appointment: CalendarIcon,
  call_back: PhoneIcon,
  wrong_number: CloseIcon,
  note: ClipboardIcon,
};

interface Props {
  options: readonly CallOutcomeOption[];
  selected: string;
  onSelect: (key: string) => void;
}

/** "What happened on this call?": two answers per row, one can be chosen */
const OutcomeGrid = ({ options, selected, onSelect }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {options.map(o => {
        const on = o.key === selected;
        // An icon name the app does not know yet: the note icon
        const Icon = on ? CheckIcon : ICONS[o.icon ?? 'note'] ?? ClipboardIcon;
        return (
          <Pressable
            key={o.key}
            onPress={() => onSelect(o.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            style={({ pressed }) => [styles.item, on && styles.itemOn, pressed && styles.pressed]}
          >
            <View style={[styles.icon, on && styles.iconOn]}>
              <Icon color={on ? colors.onPrimary : colors.primary} size={16} />
            </View>
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={3}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    item: { flexGrow: 1, flexBasis: '46%', flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, padding: 10, borderRadius: 16, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.card },
    itemOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    iconOn: { backgroundColor: c.primary },
    label: { flex: 1, fontSize: 13.5, fontWeight: '700', color: c.text },
    labelOn: { color: c.primarySoftText },
    pressed: { opacity: 0.75 },
  });

export default memo(OutcomeGrid);
