import React, { memo, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ChevronRightIcon } from '../../../../shared/icons/Icons';
import BottomSheet from '../../../dashboard/components/common/BottomSheet';
import { ChatMessage } from '../../model/chat.types';
import { dayText, previewText, timeText } from '../../model/chat.utils';
import { PinIcon } from './ChatIcons';

interface Props {
  /** Last pinned first */
  pinned: ChatMessage[];
  me: string;
  onUnpin: (m: ChatMessage) => void;
}

/** The last pinned message above the chat. A tap opens all of them. */
const PinnedBar = ({ pinned, me, onUnpin }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const count = pinned.length;
  useEffect(() => {
    if (count === 0) {
      setOpen(false);
    }
  }, [count]);

  return (
    <>
      {count ? (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Pinned messages: ${count}`} style={({ pressed }) => [styles.bar, pressed && styles.pressed]}>
          <PinIcon color={colors.link} size={20} />
          <View style={styles.flex}>
            <Text style={styles.title}>{count === 1 ? 'Pinned message' : `${count} pinned messages`}</Text>
            <Text style={styles.text} numberOfLines={1}>{previewText(pinned[0])}</Text>
          </View>
          <ChevronRightIcon color={colors.textSecondary} size={18} />
        </Pressable>
      ) : null}
      <BottomSheet visible={open} title="Pinned messages" onClose={() => setOpen(false)}>
        <ScrollView style={styles.list}>
          {pinned.map(m => (
            <View key={m.id} style={styles.item}>
              <View style={styles.flex}>
                <Text style={styles.title}>{m.senderId === me ? 'You' : m.senderName}</Text>
                <Text style={styles.full}>{previewText(m)}</Text>
                <Text style={styles.time}>{`${dayText(m.createdAt)}, ${timeText(m.createdAt)}`}</Text>
              </View>
              {m.actions?.includes('pin') ? (
                <Pressable onPress={() => onUnpin(m)} accessibilityRole="button" accessibilityLabel={`Unpin ${previewText(m)}`} style={styles.unpin}>
                  <Text style={styles.unpinText}>Unpin</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </ScrollView>
      </BottomSheet>
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    bar: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16, paddingVertical: 7, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border },
    pressed: { backgroundColor: c.primarySoft },
    title: { fontSize: 12.5, fontWeight: '800', color: c.link },
    text: { marginTop: 1, fontSize: 14, color: c.text },
    list: { maxHeight: 380 },
    item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border },
    full: { marginTop: 2, fontSize: 15, lineHeight: 21, color: c.text },
    time: { marginTop: 3, fontSize: 12, color: c.textSecondary },
    unpin: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.primarySoft },
    unpinText: { fontSize: 13.5, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(PinnedBar);
