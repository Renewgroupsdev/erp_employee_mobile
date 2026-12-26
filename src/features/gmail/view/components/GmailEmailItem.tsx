import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { GmailMessage } from '../../model/gmail.types';
import { namesOf } from '../../service/gmailMime';
import { AttachmentIcon, StarIcon } from './GmailIcons';
import GmailAvatar from './GmailAvatar';

const STAR = '#F4B400';

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** today: time | this year: "Mar 5" | older: "5/3/24" */
export const formatMailDate = (ms: number, now = new Date()) => {
  if (!ms) {
    return '';
  }
  const d = new Date(ms);
  if (d.toDateString() === now.toDateString()) {
    const h = d.getHours();
    return `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
  }
  if (d.getFullYear() === now.getFullYear()) {
    return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  }
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
};

interface Props {
  message: GmailMessage;
  onToggleStar: (m: GmailMessage) => void;
  onOpen: (m: GmailMessage) => void;
}

const GmailEmailItem = ({ message: m, onToggleStar, onOpen }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const open = useCallback(() => onOpen(m), [onOpen, m]);
  const star = useCallback(() => onToggleStar(m), [onToggleStar, m]);
  const bold = m.unread ? styles.bold : null;
  // A draft is from the user: show who it goes to
  const isDraft = m.draftId !== undefined;
  const person = isDraft ? namesOf(m.to) || '(no recipient)' : m.fromName;

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${m.unread ? 'Unread. ' : ''}${isDraft ? 'Draft to' : 'From'} ${person}. ${m.subject}. ${m.snippet}`}
      style={({ pressed }) => [styles.row, m.unread && styles.unreadRow, pressed && styles.pressed]}
    >
      <GmailAvatar name={person} seed={isDraft ? m.to : m.fromEmail} />

      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={[styles.sender, bold]} numberOfLines={1}>{person}</Text>
          <Text style={[styles.date, m.unread && styles.dateUnread]}>{formatMailDate(m.dateMs)}</Text>
        </View>
        {isDraft ? (
          <Text style={styles.draft}>Draft</Text>
        ) : (
          <Text style={styles.email} numberOfLines={1}>{m.fromEmail}</Text>
        )}
        <Text style={[styles.subject, bold]} numberOfLines={1}>{m.subject}</Text>
        <View style={styles.line}>
          <Text style={styles.snippet} numberOfLines={1}>{m.snippet}</Text>
          {m.hasAttachment ? <AttachmentIcon color={styles.icon.color as string} /> : null}
        </View>
      </View>

      <View style={styles.side}>
        {m.unread ? <View style={styles.dot} accessibilityLabel="Unread" /> : <View style={styles.dotSpace} />}
        {isDraft ? null : (
          <Pressable
            onPress={star}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={m.starred ? 'Remove star' : 'Add star'}
            style={styles.starBtn}
          >
            <StarIcon color={m.starred ? STAR : (styles.icon.color as string)} filled={m.starred} size={22} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: c.card,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    unreadRow: { backgroundColor: c.surface },
    pressed: { opacity: 0.85 },
    body: { flex: 1, gap: 2 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sender: { flex: 1, fontSize: 15, color: c.text },
    bold: { fontWeight: '700' },
    date: { fontSize: 12, color: c.textSecondary },
    dateUnread: { color: c.primary, fontWeight: '700' },
    email: { fontSize: 12, color: c.textSecondary },
    draft: { fontSize: 12, fontWeight: '600', color: c.error },
    subject: { fontSize: 14, color: c.text },
    snippet: { flex: 1, fontSize: 13, color: c.textSecondary },
    icon: { color: c.textSecondary },
    side: { alignItems: 'center', justifyContent: 'space-between', width: 34 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary, marginTop: 4 },
    dotSpace: { width: 10, height: 10, marginTop: 4 },
    starBtn: { minWidth: 34, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  });

export default memo(GmailEmailItem);
