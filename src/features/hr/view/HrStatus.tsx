import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';

/** Loading spinner / error with Retry, shown instead of a list while there is no data */
const HrStatus = ({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  if (loading) {
    return (
      <View style={styles.box}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.box}>
        <Text style={styles.error}>{error}</Text>
        <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button">
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }
  return null;
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    box: { padding: 24, alignItems: 'center', justifyContent: 'center', gap: 12 },
    error: { fontSize: 14, color: c.error, textAlign: 'center' },
    retry: { paddingHorizontal: 18, height: 36, borderRadius: 18, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    retryText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
  });

export default memo(HrStatus);
