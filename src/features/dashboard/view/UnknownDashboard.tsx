import React, { memo } from 'react';
import { StyleSheet } from 'react-native';

import { Screen, AppText } from '../../../shared/components';

/** Shown when the config names a dashboard that isn't registered */
const UnknownDashboard = () => (
  <Screen>
    <AppText variant="title">Dashboard unavailable</AppText>
    <AppText variant="caption" style={styles.caption}>
      This dashboard isn’t set up for your account. Contact your administrator.
    </AppText>
  </Screen>
);

const styles = StyleSheet.create({
  caption: { marginTop: 6 },
});

export default memo(UnknownDashboard);
