import React, { memo } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { GmailAccount } from '../../model/gmail.types';
import GmailAvatar from './GmailAvatar';

interface Props {
  visible: boolean;
  accounts: GmailAccount[];
  active: GmailAccount | null;
  busy: boolean;
  onClose: () => void;
  onSwitch: (email: string) => void;
  onAdd: () => void;
  onDisconnect: () => void;
}

/** In-app account switcher (replaces the old external Gmail account popup) */
const GmailAccountSheet = ({ visible, accounts, active, busy, onClose, onSwitch, onAdd, onDisconnect }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close accounts">
        <Pressable style={styles.sheet} onPress={undefined}>
          <Text style={styles.title}>Google accounts</Text>
          {busy ? <ActivityIndicator style={styles.busy} /> : null}
          {accounts.map(a => {
            const isActive = a.email === active?.email;
            return (
              <Pressable
                key={a.email}
                disabled={isActive}
                onPress={run(() => onSwitch(a.email))}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                style={({ pressed }) => [styles.account, pressed && styles.pressed]}
              >
                <GmailAvatar name={a.name ?? a.email} seed={a.email} photo={a.photo} size={40} />
                <View style={styles.info}>
                  <Text style={styles.name} numberOfLines={1}>{a.name ?? a.email}</Text>
                  <Text style={styles.email} numberOfLines={1}>{a.email}</Text>
                </View>
                {isActive ? <Text style={styles.badge}>Active</Text> : null}
              </Pressable>
            );
          })}
          <Pressable onPress={run(onAdd)} accessibilityRole="button" style={styles.action}>
            <Text style={styles.actionText}>+ Add another account</Text>
          </Pressable>
          {active ? (
            <Pressable onPress={run(onDisconnect)} accessibilityRole="button" style={styles.action}>
              <Text style={[styles.actionText, styles.danger]}>Disconnect {active.email}</Text>
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      paddingBottom: 28,
      gap: 4,
    },
    title: { fontSize: 16, fontWeight: '700', color: c.text, marginBottom: 8 },
    busy: { alignSelf: 'flex-start' },
    account: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 12 },
    pressed: { backgroundColor: c.subtleBackground },
    info: { flex: 1 },
    name: { fontSize: 15, fontWeight: '600', color: c.text },
    email: { fontSize: 12, color: c.textSecondary },
    badge: { fontSize: 12, fontWeight: '700', color: c.successText, backgroundColor: c.successSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
    action: { minHeight: 48, justifyContent: 'center' },
    actionText: { fontSize: 14, fontWeight: '600', color: c.primary },
    danger: { color: c.error },
  });

export default memo(GmailAccountSheet);
