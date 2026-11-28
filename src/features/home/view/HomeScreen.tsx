import React, { memo, useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { Screen, AppText, AppButton } from '../../../shared/components';
import { Routes } from '../../../navigation/routes';
import { useAppNavigation } from '../../../navigation/hooks';

const HomeScreen = () => {
  const navigation = useAppNavigation();

  const openProfile = useCallback(() => {
    navigation.navigate(Routes.Profile, { userId: '101', name: 'John' });
  }, [navigation]);

  return (
    <Screen>
      <AppText variant="title">Home</AppText>
      <AppText variant="caption" style={styles.subtitle}>
        Pick a screen to open.
      </AppText>

      <AppButton title="Open profile" onPress={openProfile} style={styles.gap} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  subtitle: { marginTop: 6, marginBottom: 28 },
  gap: { marginBottom: 12 },
});

export default memo(HomeScreen);
