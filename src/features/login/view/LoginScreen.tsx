import React, { memo, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import useAppTheme from '../../../core/theme/useAppTheme';
import {
  AlertIcon,
  ArrowRightIcon,
  LocationIcon,
  LockIcon,
  UserIcon,
} from '../../../shared/icons/Icons';
import LoginHero from '../../../shared/components/LoginHero';
import AuthTextField from '../../../shared/components/AuthTextField';
import RememberCheckbox from '../../../shared/components/RememberCheckbox';
import { useLoginViewModel } from '../viewmodel/useLoginViewModel';
import {
  IDENTIFIER_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '../model/loginValidation';

const CURRENT_YEAR = new Date().getFullYear();

const LoginScreen = () => {
  const colors = useAppTheme();
  const vm = useLoginViewModel();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // When the keyboard opens, scroll the form up so the password field
  // and Log in button sit above the keyboard instead of behind it.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  return (
    // Edge-to-edge is on (android/gradle.properties), so Android no longer
    // resizes the window for the keyboard. 'padding' on BOTH platforms makes
    // the screen shrink above the keyboard.
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.surface }]}
      behavior="padding"
    >
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <LoginHero />

        <SafeAreaView
          edges={['bottom']}
          style={[styles.sheet, { backgroundColor: colors.surface }]}
        >
          <Text
            style={[styles.title, { color: colors.text }]}
            accessibilityRole="header"
          >
            Welcome back
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Log in to continue to your account
          </Text>

          <View style={styles.form}>
            <AuthTextField
              ref={vm.identifierRef}
              label="Username, employee ID or mobile"
              icon={UserIcon}
              placeholder="Enter username, ID or mobile"
              value={vm.identifier}
              onChangeText={vm.onChangeIdentifier}
              onBlur={vm.onBlurIdentifier}
              error={vm.identifierError}
              editable={!vm.isLoading}
              maxLength={IDENTIFIER_MAX_LENGTH}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={vm.focusPassword}
            />

            <AuthTextField
              ref={vm.passwordRef}
              label="Password"
              icon={LockIcon}
              placeholder="Enter your password"
              value={vm.password}
              onChangeText={vm.onChangePassword}
              onBlur={vm.onBlurPassword}
              error={vm.passwordError}
              editable={!vm.isLoading}
              maxLength={PASSWORD_MAX_LENGTH}
              secureToggle
              showSecure={vm.showPassword}
              onToggleSecure={vm.toggleShowPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={vm.onSubmit}
            />
          </View>

          <View style={styles.optionsRow}>
            <RememberCheckbox
              checked={vm.remember}
              onToggle={vm.toggleRemember}
              disabled={vm.isLoading}
            />
            <Pressable
              onPress={vm.onForgotPassword}
              hitSlop={8}
              style={styles.linkHit}
              accessibilityRole="link"
            >
              <Text style={[styles.link, { color: colors.link }]}>
                Forgot password?
              </Text>
            </Pressable>
          </View>

          {!!vm.generalError && (
            <View
              style={[styles.banner, { backgroundColor: colors.errorBackground }]}
              accessibilityLiveRegion="polite"
            >
              <AlertIcon size={18} strokeWidth={2} color={colors.error} />
              <Text style={[styles.bannerText, { color: colors.error }]}>
                {vm.generalError}
              </Text>
            </View>
          )}

          <Pressable
            onPress={vm.onSubmit}
            disabled={vm.isLoading}
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            accessibilityRole="button"
            accessibilityLabel="Log in"
            accessibilityState={{ busy: vm.isLoading, disabled: vm.isLoading }}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.buttonBackground },
              (pressed || vm.isLoading) && styles.buttonDim,
            ]}
          >
            {vm.isLoading ? (
              <>
                <ActivityIndicator color={colors.buttonText} />
                <Text style={[styles.buttonText, { color: colors.buttonText }]}>
                  {vm.loadingText}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.buttonText, { color: colors.buttonText }]}>
                  Log in
                </Text>
                <ArrowRightIcon strokeWidth={2} color={colors.buttonText} />
              </>
            )}
          </Pressable>

          {/* Location status: loaded when this screen opens */}
          {/* {!!vm.locationMessage && (
            <View style={styles.locationRow} accessibilityLiveRegion="polite">
              {vm.locationStatus === 'loading' ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                <LocationIcon
                  size={16}
                  strokeWidth={2}
                  color={vm.locationStatus === 'ready' ? colors.success : colors.error}
                />
              )}

              <Text
                style={[
                  styles.locationText,
                  {
                    color:
                      vm.locationStatus === 'error'
                        ? colors.error
                        : vm.locationStatus === 'ready'
                        ? colors.success
                        : colors.textSecondary,
                  },
                ]}
              >
                {vm.locationMessage}
              </Text>

              {!!vm.locationActionLabel && (
                <Pressable
                  onPress={vm.onLocationAction}
                  hitSlop={8}
                  style={styles.locationAction}
                  accessibilityRole="button"
                >
                  <Text style={[styles.locationActionText, { color: colors.link }]}>
                    {vm.locationActionLabel}
                  </Text>
                </Pressable>
              )}
            </View>
          )} */}

          <View style={styles.spacer} />

          <Text style={[styles.footer, { color: colors.textSecondary }]}>
            © {CURRENT_YEAR} Renew Plus Hair and Skin Care Pvt Ltd
          </Text>
        </SafeAreaView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -36,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 32,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14.5,
    lineHeight: 20,
  },
  form: {
    marginTop: 28,
    gap: 18,
  },
  optionsRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkHit: {
    minHeight: 44,
    justifyContent: 'center',
  },
  link: {
    fontSize: 14,
    fontWeight: '700',
  },
  banner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  bannerText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
  button: {
    marginTop: 22,
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#0c63b0',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  buttonDim: {
    opacity: 0.75,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  locationRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  locationText: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  locationAction: {
    minHeight: 44,
    justifyContent: 'center',
  },
  locationActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  spacer: {
    flexGrow: 1,
    minHeight: 24,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
  },
});

export default memo(LoginScreen);