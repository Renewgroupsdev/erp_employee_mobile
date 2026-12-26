import React, { memo, useCallback, useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { PushService } from '../../../../core/push/pushService';
import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';

/** DEBUG BUILDS ONLY: the push token of this phone, to send a test message from the Firebase console */
const DeviceTokenCard = () => {
  const styles = useThemedStyles(makeStyles);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    PushService.getDeviceToken()
      .then(setToken)
      .catch(e => setError(e instanceof Error ? e.message : 'Could not get the token.'));
  }, []);

  useEffect(() => {
    load();
    return PushService.onTokenChange(setToken);
  }, [load]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Push test token (debug only)</Text>
      <Text style={styles.token} selectable>{error ?? token ?? 'Loading…'}</Text>
      <Pressable
        onPress={() => (token ? Share.share({ message: token }).catch(() => undefined) : load())}
        accessibilityRole="button"
        style={styles.button}
      >
        <Text style={styles.buttonText}>{token ? 'Copy / share token' : 'Try again'}</Text>
      </Pressable>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { backgroundColor: c.card, borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: c.border },
    title: { fontSize: 14, fontWeight: '700', color: c.text },
    token: { fontSize: 12, color: c.textSecondary },
    button: { minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    buttonText: { fontSize: 14, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(DeviceTokenCard);
