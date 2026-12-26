import React, { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { badgeText } from '../../model/chat.utils';
import { useChatUnread } from '../../viewmodel/useChatUnread';
import { ChatIcon } from './ChatIcons';

/** Space a scrolling list needs at its end, so the button does not cover the last row */
export const CHAT_FAB_SPACE = 76;

/** Floating chat button, bottom right of the screen it is in, with the number of unread messages */
const ChatFab = ({ onPress }: { onPress: () => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const unread = useChatUnread();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={unread ? `Open chat, ${unread} unread` : 'Open chat'} style={({ pressed }) => [styles.fab, pressed && styles.pressed]}>
      <ChatIcon color={colors.buttonText} size={27} strokeWidth={2} />
      {unread > 0 ? <Text style={styles.badge}>{badgeText(unread)}</Text> : null}
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    fab: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      width: 58,
      height: 58,
      borderRadius: 29,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
      elevation: 6,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
    },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      minWidth: 24,
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: c.surface,
      overflow: 'hidden',
      fontSize: 12,
      fontWeight: '800',
      textAlign: 'center',
      color: '#FFFFFF',
      backgroundColor: '#D32F2F',
    },
    pressed: { opacity: 0.8 },
  });

export default memo(ChatFab);
