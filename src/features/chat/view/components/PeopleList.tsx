import React, { memo, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { AppButton } from '../../../../shared/components';
import BottomSheet from '../../../dashboard/components/common/BottomSheet';
import { ChatPerson } from '../../model/chat.types';
import { badgeText, pinnedFirst } from '../../model/chat.utils';
import { PinIcon } from './ChatIcons';
import MenuRow from './MenuRow';
import PersonAvatar from './PersonAvatar';

interface Props {
  people: ChatPerson[] | null;
  error: string | null;
  onRetry: () => void;
  onOpen: (p: ChatPerson) => void;
  /** With it: a long press pins the person to the top, or takes them off */
  onPin?: (p: ChatPerson, on: boolean) => void;
  emptyText?: string;
}

/** People of the branch. A tap opens the personal chat. */
const PeopleList = ({ people, error, onRetry, onOpen, onPin, emptyText = 'No members in this branch.' }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const rows = useMemo(() => people && pinnedFirst(people), [people]);
  const [open, setOpen] = useState(false);
  /** Stays set while the menu slides out */
  const [chosen, setChosen] = useState<ChatPerson | null>(null);

  if (!rows) {
    return (
      <View style={styles.center}>
        {error ? (
          <>
            <Text style={styles.error}>{error}</Text>
            <AppButton title="Retry" onPress={onRetry} />
          </>
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }
  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={p => p.id}
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
        ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
        renderItem={({ item: p }) => (
          <Pressable
            onPress={p.canChat ? () => onOpen(p) : undefined}
            onLongPress={onPin ? () => {
              setChosen(p);
              setOpen(true);
            } : undefined}
            delayLongPress={300}
            disabled={!p.canChat && !onPin}
            accessibilityRole="button"
            accessibilityLabel={`Chat with ${p.name}${p.unread ? `, ${p.unread} unread` : ''}${p.pinnedAt ? ', pinned' : ''}`}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <PersonAvatar id={p.id} name={p.name} online={p.online} />
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
              <Text style={styles.sub} numberOfLines={1}>{p.lastMessage?.text ?? p.role}</Text>
            </View>
            {p.pinnedAt ? <PinIcon color={colors.link} size={17} /> : null}
            {p.unread > 0 ? (
              <Text style={styles.badge}>{badgeText(p.unread)}</Text>
            ) : (
              <Text style={[styles.state, p.online && styles.online]}>{p.online ? 'Online' : 'Offline'}</Text>
            )}
          </Pressable>
        )}
      />
      <BottomSheet visible={open} title={chosen?.name ?? ''} onClose={() => setOpen(false)}>
        {chosen ? (
          <MenuRow
            label={chosen.pinnedAt ? 'Unpin' : 'Pin to top'}
            Icon={PinIcon}
            onPress={() => {
              onPin?.(chosen, !chosen.pinnedAt);
              setOpen(false);
            }}
          />
        ) : null}
      </BottomSheet>
    </>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    list: { flex: 1, backgroundColor: c.surface },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    error: { fontSize: 14, color: c.error, textAlign: 'center' },
    empty: { padding: 32, fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border },
    pressed: { backgroundColor: c.primarySoft },
    name: { fontSize: 15, fontWeight: '700', color: c.text },
    sub: { marginTop: 2, fontSize: 13, color: c.textSecondary },
    state: { fontSize: 12, color: c.textSecondary },
    online: { fontWeight: '700', color: c.successText },
    badge: { minWidth: 22, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 11, overflow: 'hidden', fontSize: 12, fontWeight: '800', textAlign: 'center', color: c.buttonText, backgroundColor: c.primary },
  });

export default memo(PeopleList);
