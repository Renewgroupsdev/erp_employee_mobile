import React, { memo, useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CheckIcon } from '../../../../shared/icons/Icons';
import { ChatFile, ChatMessage } from '../../model/chat.types';
import { sizeText, timeText } from '../../model/chat.utils';
import { isBigEmoji } from '../../model/emoji';
import { splitTags } from '../../model/mentions';
import { DocumentIcon, MegaphoneIcon, PinIcon } from './ChatIcons';
import PersonAvatar, { colorOf } from './PersonAvatar';

const PHOTO_WIDTH = 230;
/** Portrait photos are cut, so one photo never fills the screen */
const photoHeight = (f: ChatFile) => (f.width && f.height ? Math.min(300, Math.max(120, (PHOTO_WIDTH * f.height) / f.width)) : 180);

interface Props {
  message: ChatMessage;
  /** Id of the logged-in user */
  me: string;
  /** Group chat: name and picture of the writer */
  showSender: boolean;
  /** First / last message of a row of messages by the same person */
  first: boolean;
  last: boolean;
  pinned: boolean;
  onRetry: (m: ChatMessage) => void;
  /** Group chat of a branch: marks messages that went to all branches */
  showToAll: boolean;
  /** Long press: opens the menu */
  onMenu: (m: ChatMessage) => void;
  onOpenFile: (f: ChatFile, all: ChatFile[]) => void;
}

const MessageBubble = ({ message: m, me, showSender, first, last, pinned, showToAll, onRetry, onMenu, onOpenFile }: Props) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const mine = m.senderId === me;
  const taggedMe = !mine && (m.mentions ?? []).some(p => p.id === me);
  const failed = m.status === 'failed';
  const images = (m.files ?? []).filter(f => f.kind === 'image');
  const docs = (m.files ?? []).filter(f => f.kind === 'file');
  const big = !m.files?.length && isBigEmoji(m.text);

  // A message written now pops in; loaded messages are simply there
  const pop = useRef(new Animated.Value(m.status === 'sending' ? 0 : 1)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start();
  }, [pop]);

  const menu = m.status === 'sending' ? undefined : () => onMenu(m);
  const other = !mine && showSender;
  return (
    <Animated.View style={[styles.row, mine && styles.rowMine, first && styles.gap, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
      {other ? <View style={styles.side}>{last ? <PersonAvatar id={m.senderId} name={m.senderName} size={32} /> : null}</View> : null}
      <Pressable
        accessible={failed} // otherwise the photos and files inside can be reached one by one
        onPress={failed ? () => onRetry(m) : undefined}
        onLongPress={menu}
        delayLongPress={300}
        accessibilityRole={failed ? 'button' : undefined}
        style={[styles.bubble, big ? styles.bigBubble : mine ? styles.mine : styles.other, !big && last && (mine ? styles.tailMine : styles.tailOther), taggedMe && styles.tagged]}
      >
        {other && first ? (
          <Text style={[styles.sender, !isDark && { color: colorOf(m.senderId) }]} numberOfLines={1}>
            {m.senderName}
            {m.senderRole ? <Text style={styles.role}>{`  ${m.senderRole}`}</Text> : null}
          </Text>
        ) : null}

        {m.toAll && showToAll ? (
          <View style={styles.toAll}>
            <MegaphoneIcon color={mine && !big ? colors.onPrimaryMuted : colors.link} size={14} strokeWidth={2.2} />
            <Text style={[styles.toAllText, mine && !big && styles.metaMine]}>All branches</Text>
          </View>
        ) : null}

        {taggedMe ? <Text style={styles.taggedText}>@ You were mentioned</Text> : null}

        {images.length ? (
          <View style={styles.photos}>
            {images.map((f, i) => (
              <Pressable key={`${f.uri}-${i}`} onPress={() => onOpenFile(f, images)} onLongPress={menu} accessibilityRole="imagebutton" accessibilityLabel={`Open photo ${f.name}`}>
                <Image source={{ uri: f.uri }} resizeMode="cover" style={[styles.photo, images.length === 1 ? { width: PHOTO_WIDTH, height: photoHeight(f) } : styles.photoSmall]} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {docs.map((f, i) => (
          <Pressable key={`${f.uri}-${i}`} onPress={() => onOpenFile(f, docs)} onLongPress={menu} accessibilityRole="button" accessibilityLabel={`Open file ${f.name}`} style={[styles.doc, mine && styles.docMine]}>
            <DocumentIcon color={mine ? colors.onPrimary : colors.link} size={26} />
            <View style={styles.shrink}>
              <Text style={[styles.docName, mine && styles.textMine]} numberOfLines={1} ellipsizeMode="middle">{f.name}</Text>
              <Text style={[styles.docSize, mine && styles.metaMine]}>{sizeText(f.size)}</Text>
            </View>
          </Pressable>
        ))}

        {m.text ? (
          <Text style={big ? styles.bigText : [styles.text, mine && styles.textMine]}>
            {m.mentions?.length
              ? splitTags(m.text, m.mentions).map((p, i) =>
                  p.tag ? <Text key={i} style={[styles.tag, mine && styles.tagMine, p.tag.id === me && styles.tagMe]}>{p.text}</Text> : p.text,
                )
              : m.text}
          </Text>
        ) : null}

        <View style={[styles.meta, big && styles.metaBig]}>
          {pinned ? <PinIcon color={mine && !big ? colors.onPrimaryMuted : colors.textSecondary} size={13} strokeWidth={2.2} /> : null}
          <Text style={[styles.time, mine && !big && styles.metaMine, failed && (big ? styles.failedBig : styles.failed)]}>
            {failed ? 'Not sent. Tap to try again.' : m.status === 'sending' ? 'Sending…' : `${m.edited ? 'Edited · ' : ''}${timeText(m.createdAt)}`}
          </Text>
          {mine && !m.status ? <CheckIcon color={big ? colors.textSecondary : colors.onPrimaryMuted} size={13} strokeWidth={2.6} /> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    shrink: { flexShrink: 1 },
    row: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 3, paddingRight: 44 },
    rowMine: { justifyContent: 'flex-end', paddingRight: 0, paddingLeft: 60 },
    gap: { marginTop: 10 },
    side: { width: 40 },
    bubble: { flexShrink: 1, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, borderRadius: 20 },
    mine: { backgroundColor: c.primary, elevation: 1 },
    other: { backgroundColor: c.surface, elevation: 1 },
    tailMine: { borderBottomRightRadius: 5 },
    tailOther: { borderBottomLeftRadius: 5 },
    toAll: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 3 },
    toAllText: { fontSize: 12, fontWeight: '700', color: c.link },
    bigBubble: { paddingHorizontal: 4 },
    bigText: { fontSize: 46, lineHeight: 58, color: c.text },
    sender: { marginBottom: 3, fontSize: 13, fontWeight: '800', color: c.link },
    role: { fontSize: 11.5, fontWeight: '500', color: c.textSecondary },
    text: { fontSize: 15.5, lineHeight: 21.5, color: c.text },
    textMine: { color: c.onPrimary },
    tag: { fontWeight: '800', color: c.link },
    tagMine: { color: c.onPrimary, textDecorationLine: 'underline' },
    tagMe: { color: c.badgeText, backgroundColor: c.badge },
    tagged: { borderWidth: 1.5, borderColor: c.badge },
    taggedText: { marginBottom: 3, fontSize: 11.5, fontWeight: '800', color: c.warningText },
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, maxWidth: PHOTO_WIDTH, marginHorizontal: -5, marginBottom: 5 },
    photo: { borderRadius: 15, backgroundColor: c.mutedChip },
    photoSmall: { width: (PHOTO_WIDTH - 4) / 2, height: (PHOTO_WIDTH - 4) / 2 },
    doc: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 190, marginHorizontal: -4, marginBottom: 5, padding: 10, borderRadius: 14, backgroundColor: c.primarySoft },
    docMine: { backgroundColor: 'rgba(255,255,255,0.18)' },
    docName: { fontSize: 14, fontWeight: '700', color: c.text },
    docSize: { marginTop: 1, fontSize: 12, color: c.textSecondary },
    meta: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 3, marginTop: 2 },
    metaBig: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: c.surface },
    time: { fontSize: 11, color: c.textSecondary },
    metaMine: { color: c.onPrimaryMuted },
    failed: { fontWeight: '700', color: c.onPrimary },
    failedBig: { fontWeight: '700', color: c.error },
  });

export default memo(MessageBubble);
