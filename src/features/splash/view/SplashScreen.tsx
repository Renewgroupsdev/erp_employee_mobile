import React, { memo, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { Routes } from '../../../navigation/routes';
import { ScreenProps } from '../../../navigation/types';
import { NavConfigService } from '../../../navigation/dynamic/navConfigStore';
import { getAccess } from '../../../core/access/accessStore';
import { NavPlan } from '../../../navigation/dynamic/navPlan';
import DashboardBackdrop from '../../dashboard/components/common/DashboardBackdrop';
import { getSessionUser } from '../../login/model/sessionUser';
import { AuthService } from '../../login/service/authService';
import { NotificationFlow } from '../../notifications/service/notificationFlow';

const logo = require('../../../../assets/images/app_logo/brand-logo-renew.png');

const MIN_SPLASH_TIME = 2000;

// brand-logo-renew.png size in pixels (keeps the proportions)
const LOGO_WIDTH = 680;
const LOGO_HEIGHT = 192;

const TRACK_WIDTH = 140;
const BAR_WIDTH = 56;

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Splash: brand wash backdrop (same as the dashboard), the logo on a white card
 * (keeps its true colors in dark mode too), and a slim loading bar.
 */
const SplashScreen = ({ navigation }: ScreenProps<'Splash'>) => {
  const { isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  // Logo always fits with room around it: 60% of the screen width, never above 250
  const { width: screenWidth } = useWindowDimensions();
  const logoWidth = Math.min(screenWidth * 0.6, 250);
  const logoHeight = logoWidth * (LOGO_HEIGHT / LOGO_WIDTH);

  const opacity = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(16)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const bar = useRef(new Animated.Value(-BAR_WIDTH)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();

    const barLoop = Animated.loop(
      Animated.timing(bar, {
        toValue: TRACK_WIDTH,
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    barLoop.start();

    let active = true;

    Promise.all([
      AuthService.restoreSession().catch(() => false),
      NavConfigService.load(), // saved tabs + dashboard, so there is no flicker
      // Started by a notification tap: no extra waiting
      NotificationFlow.startedByTap().then(tapped => (tapped ? undefined : wait(MIN_SPLASH_TIME))),
    ]).then(async ([isLoggedIn]) => {
      if (isLoggedIn) {
        const fresh = await AuthService.bootstrap();
        await NavPlan.refresh(fresh ?? getAccess()).catch(() => undefined);
      }
      if (!active) {
        return;
      }
      if (isLoggedIn) {
        await NotificationFlow.enterApp();
      } else {
        navigation.replace(Routes.Login);
      }
    });

    return () => {
      active = false;
      barLoop.stop();
    };
  }, [navigation, opacity, rise, scale, bar]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <DashboardBackdrop />

      <Animated.View
        style={[styles.card, { opacity, transform: [{ translateY: rise }, { scale }] }]}
      >
        <Animated.Image
          source={logo}
          resizeMode="contain"
          style={{ width: logoWidth, height: logoHeight }}
          accessibilityLabel="Renew+ Hair and Skin Care"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>

      <Animated.View style={[styles.track, { opacity }]} accessibilityLabel="Loading">
        <Animated.View style={[styles.bar, { transform: [{ translateX: bar }] }]} />
      </Animated.View>
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.backdropBottom, // fallback under the backdrop
    },
    // White plate: the logo keeps its real colors on light and dark backgrounds
    card: {
      backgroundColor: '#FFFFFF',
      borderRadius: 28,
      paddingVertical: 28,
      paddingHorizontal: 28,
      alignItems: 'center',
      shadowColor: c.primary,
      shadowOpacity: isDark ? 0.4 : 0.14,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 10 },
      elevation: 8,
    },
    track: {
      width: TRACK_WIDTH,
      height: 4,
      borderRadius: 2,
      marginTop: 36,
      overflow: 'hidden',
      backgroundColor: c.brandGreenSoft,
    },
    bar: {
      width: BAR_WIDTH,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.brandGreen,
    },
  });

export default memo(SplashScreen);
