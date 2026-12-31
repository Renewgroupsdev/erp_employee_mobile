import React, { memo } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import useAppTheme from '../../core/theme/useAppTheme';

const logo = require('../../../assets/images/app_logo/renew_plus_logo.png');

/** Green top section with leaf shapes + logo */
const LoginHero = () => {   
  const colors = useAppTheme();

  return (
    <View style={[styles.hero, { backgroundColor: colors.primary }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 300"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Path d="M300,-40 C400,0 420,120 360,210 C296,150 268,48 300,-40 Z" fill="rgba(255,255,255,0.07)" />
        <Path d="M300,-40 C328,40 350,128 360,210" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} />
        <Path d="M-50,262 C-6,168 92,138 158,160 C116,242 26,282 -50,262 Z" fill="rgba(0,0,0,0.14)" />
        <Path d="M36,56 C66,22 118,20 144,40 C112,72 66,74 36,56 Z" fill="none" stroke={colors.accent} strokeOpacity={0.45} strokeWidth={1.5} />
      </Svg>

      <View style={styles.logoRing}>
        <View style={styles.logoCircle}>
          <Image
            source={logo}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Renew Plus logo"
          />
        </View>
      </View>

      <View style={styles.brandBlock}>
        <Text style={[styles.brand, { color: colors.headerText }]}>Renew Plus</Text>
        <Text style={styles.tagline}>Hair &amp; Skin Care</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  hero: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 36,
    overflow: 'hidden',
  },
  logoRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    padding: 4,
    backgroundColor: 'rgba(201,165,107,0.55)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.28,
        shadowRadius: 16,
      },
      android: { elevation: 10 },
    }),
  },
  logoCircle: {
    flex: 1,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 72,
    height: 72,
  },
  brandBlock: {
    marginTop: 14,
    alignItems: 'center',
  },
  brand: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tagline: {
    marginTop: 2,
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
  },
});

export default memo(LoginHero);