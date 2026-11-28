import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCurrentRole } from '../../../core/auth';
import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppButton } from '../../../shared/components';
import { confirmLogout } from '../../login/service/confirmLogout';

/**
 * Safe fallback for a role this app does not support (or a session with no role).
 * It is the ONLY tab such a user gets. They can read why and log out.
 */
const AccessRestrictedScreen = () => {
  const styles = useThemedStyles(makeStyles);
  const role = useCurrentRole();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          Access restricted
        </Text>
        <Text style={styles.message}>
          {role.raw
            ? `The "${role.raw}" role is not available in this app yet.`
            : 'Your account has no role assigned.'}
          {'\n'}Please contact your administrator.
        </Text>
      </View>
      <View style={styles.footer}>
        <AppButton title="Log out" onPress={confirmLogout} />
      </View>
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
    title: { fontSize: 20, fontWeight: '800', color: c.text },
    message: { fontSize: 14.5, color: c.textSecondary, textAlign: 'center', lineHeight: 21 },
    footer: { padding: 16 },
  });

export default memo(AccessRestrictedScreen);
