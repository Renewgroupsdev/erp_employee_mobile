import React, { memo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CloseIcon, LockIcon } from '../../../../shared/icons/Icons';
import GradientFill from './GradientFill';

interface Props {
  avatar?: ReactNode;
  title: string;
  subtitle: string;
  /** Show a lock before the subtitle */
  locked?: boolean;
  onClose: () => void;
  /** Below the title, on the same gradient (tabs) */
  children?: ReactNode;
}

const ChatHeader = ({ avatar, title, subtitle, locked, onClose, children }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <GradientFill />
      <View style={styles.row}>
        {avatar}
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle ? (
            <View style={styles.subRow}>
              {locked ? <LockIcon color={colors.onPrimaryMuted} size={13} /> : null}
              <Text style={styles.sub} numberOfLines={1}>{subtitle}</Text>
            </View>
          ) : null}
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <CloseIcon color={colors.onPrimary} size={22} />
        </Pressable>
      </View>
      {children}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    header: { gap: 12, paddingHorizontal: 14, paddingBottom: 12, overflow: 'hidden', backgroundColor: c.primary },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    title: { fontSize: 17.5, fontWeight: '800', color: c.onPrimary },
    subRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    sub: { flexShrink: 1, fontSize: 12.5, color: c.onPrimaryMuted },
    button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.headerButtonBg },
    pressed: { opacity: 0.7 },
  });

export default memo(ChatHeader);
