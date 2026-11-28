import React, { ComponentType, memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useAppTheme from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { IconProps } from '../../../../shared/icons/Icons';

interface Props {
  Icon: ComponentType<IconProps>;
  label: string;
  badge?: number;
  onPress?: () => void;
}

/** Soft square button on the white header, with optional badge */
const HeaderIconButton = ({ Icon, label, badge = 0, onPress }: Props) => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={badge > 0 ? `${label}, ${badge} unread` : label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon color={colors.link} size={22} strokeWidth={2} />
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    button: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.subtleBackground,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.7 },
    badge: {
      position: 'absolute',
      top: -6,
      right: -6,
      minWidth: 20,
      height: 20,
      paddingHorizontal: 5,
      borderRadius: 10,
      backgroundColor: c.badge,
      borderWidth: 2,
      borderColor: c.surface, // ring matches the white header
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: { color: c.badgeText, fontSize: 11, fontWeight: '700' },
  });

export default memo(HeaderIconButton);
