import React, { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { IconProps } from '../../../../shared/icons/Icons';

interface Props {
  label: string;
  Icon: React.ComponentType<IconProps>;
  onPress: () => void;
  danger?: boolean;
}

/** One line of a long-press menu */
const MenuRow = ({ label, Icon, onPress, danger = false }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Icon color={danger ? colors.error : colors.link} size={23} />
      <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 54, paddingHorizontal: 10, borderRadius: 14 },
    pressed: { backgroundColor: c.primarySoft },
    label: { fontSize: 16, fontWeight: '600', color: c.text },
    danger: { color: c.error },
  });

export default memo(MenuRow);
