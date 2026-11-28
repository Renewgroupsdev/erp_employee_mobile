import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../theme/colors';
import useThemedStyles from '../theme/useThemedStyles';

interface Props {
  title?: string;
  message?: string;
}

/** Shown instead of a screen / dashboard the user is not allowed to see */
const AccessDeniedView = ({
  title = 'Access restricted',
  message = 'You do not have permission to view this screen.',
}: Props) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.wrap} accessibilityRole="alert">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 6,
      backgroundColor: c.background,
    },
    title: { fontSize: 16, fontWeight: '800', color: c.text },
    message: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
  });

export default memo(AccessDeniedView);
