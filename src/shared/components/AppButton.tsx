import React, { memo } from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';

import useAppTheme from '../../core/theme/useAppTheme';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: 'primary' | 'outline';
  style?: StyleProp<ViewStyle>;
}

const AppButton = ({
  title,
  variant = 'primary',
  style,
  disabled,
  ...rest
}: Props) => {
  const colors = useAppTheme();
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        isPrimary
          ? { backgroundColor: colors.buttonBackground }
          : { borderColor: colors.buttonBackground, borderWidth: 1.5 },
        (pressed || disabled) && styles.dim,
        style,
      ]}
      {...rest}
    >
      <Text
        style={[
          styles.label,
          { color: isPrimary ? colors.buttonText : colors.buttonBackground },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  label: { fontSize: 16, fontWeight: '600' },
  dim: { opacity: 0.6 },
});

export default memo(AppButton);
