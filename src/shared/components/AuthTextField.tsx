import React, {
  ComponentRef,
  ComponentType,
  forwardRef,
  memo,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import useAppTheme from '../../core/theme/useAppTheme';
import {
  AlertIcon,
  EyeIcon,
  EyeOffIcon,
  IconProps,
} from '../icons/Icons';

/**
 * What the parent can do with this field.
 * Use: const ref = useRef<AuthTextFieldHandle>(null); ref.current?.focus();
 */
export interface AuthTextFieldHandle {
  focus: () => void;
  blur: () => void;
  clear: () => void;
  isFocused: () => boolean;
}

interface Props extends TextInputProps {
  label: string;
  icon: ComponentType<IconProps>;
  error?: string;

  /** Adds the show / hide password button */
  secureToggle?: boolean;
  showSecure?: boolean;
  onToggleSecure?: () => void;
}

type FocusEvent = Parameters<NonNullable<TextInputProps['onFocus']>>[0];
type BlurEvent = Parameters<NonNullable<TextInputProps['onBlur']>>[0];

const AuthTextField = forwardRef<AuthTextFieldHandle, Props>(
  (
    {
      label,
      icon: Icon,
      error,
      secureToggle = false,
      showSecure = false,
      onToggleSecure,
      onFocus,
      onBlur,
      style,
      secureTextEntry,
      ...inputProps
    },
    ref,
  ) => {
    const colors = useAppTheme();
    const [focused, setFocused] = useState(false);

    // Internal ref: the TextInput type never leaves this file
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        clear: () => inputRef.current?.clear(),
        isFocused: () => inputRef.current?.isFocused() ?? false,
      }),
      [],
    );

    const handleFocus = useCallback(
      (event: FocusEvent) => {
        setFocused(true);
        onFocus?.(event);
      },
      [onFocus],
    );

    const handleBlur = useCallback(
      (event: BlurEvent) => {
        setFocused(false);
        onBlur?.(event);
      },
      [onBlur],
    );

    // Dynamic colors
    const borderColor = error
      ? colors.error
      : focused
      ? colors.link
      : colors.inputBorder;

    const backgroundColor = error
      ? colors.errorBackground
      : colors.inputBackground;

    const iconColor = error
      ? colors.error
      : focused
      ? colors.link
      : colors.placeholder;

    return (
      <View style={styles.wrapper}>
        {/* Label */}
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

        {/* Input container */}
        <View
          style={[
            styles.box,
            { borderColor, backgroundColor },
            secureToggle && styles.boxWithToggle,
          ]}
        >
          <Icon color={iconColor} />

          <TextInput
            ref={inputRef}
            {...inputProps}
            secureTextEntry={secureToggle ? !showSecure : secureTextEntry}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={label}
            style={[styles.input, { color: colors.text }, style]}
          />

          {/* Password visibility toggle */}
          {secureToggle && (
            <Pressable
              onPress={onToggleSecure}
              hitSlop={6}
              style={styles.toggle}
              accessibilityRole="button"
              accessibilityLabel={showSecure ? 'Hide password' : 'Show password'}
            >
              {showSecure ? (
                <EyeOffIcon color={iconColor} />
              ) : (
                <EyeIcon color={iconColor} />
              )}
            </Pressable>
          )}
        </View>

        {/* Error message */}
        {!!error && (
          <View style={styles.errorRow} accessibilityLiveRegion="polite">
            <AlertIcon size={15} strokeWidth={2} color={colors.error} />
            <Text style={[styles.errorText, { color: colors.error }]}>
              {error}
            </Text>
          </View>
        )}
      </View>
    );
  },
);

AuthTextField.displayName = 'AuthTextField';

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  box: {
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  boxWithToggle: {
    paddingRight: 6,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    paddingVertical: 0,
    ...Platform.select({
      android: { includeFontPadding: false },
    }),
  },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});

export default memo(AuthTextField);