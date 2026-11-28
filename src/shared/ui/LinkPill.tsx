import React, { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { ArrowRightIcon } from '../icons/Icons';

interface Props {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}

/** Small outlined "View details →" button for a card header (comfortable touch target) */
const LinkPill = ({ label, onPress, accessibilityLabel }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <Text style={styles.text} numberOfLines={1}>
        {label}
      </Text>
      <ArrowRightIcon color={colors.text} size={13} strokeWidth={2.4} />
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      minHeight: 34,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    pressed: { opacity: 0.85 },
    text: { fontSize: 12, fontWeight: '700', color: c.text },
  });

export default memo(LinkPill);
