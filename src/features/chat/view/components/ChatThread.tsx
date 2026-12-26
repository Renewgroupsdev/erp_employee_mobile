import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../../shared/alert';
import { AppButton } from '../../../../shared/components';
import { ChatFile, ChatMention, ChatMessage, ChatThreadRef } from '../../model/chat.types';
import { badgeText, ChatRow, countNewer } from '../../model/chat.utils';
import { useChatThread } from '../../viewmodel/useChatThread';
import ChatBackground from './ChatBackground';
import { ChatIcon, ChevronDownIcon } from './ChatIcons';
import Composer from './Composer';
import MessageBubble from './MessageBubble';
import MessageMenu from './MessageMenu';
import PinnedBar from './PinnedBar';
import PhotoViewer, { OpenPhotos } from './PhotoViewer';

interface Props {
  kind: ChatThreadRef['kind'];
  id: string;
  /** Id of the logged-in user */
  me: string;
  placeholder: string;
  /** Who can read the messages */
  hint: string;
  emptyText: string;
  /** False while another tab covers it */
  visible?: boolean;
}

/** Scrolled up further than this: show the button that goes to the newest message */
const AWAY_PX = 250;
/** The "New messages" line stays this long after it came on the screen */
const UNREAD_LINE_MS = 3000;

/** Messages + text box of one chat. Give it a `key` with the user and the chat. */
const ChatThread = ({ kind, id, me, placeholder, hint, emptyText, visible = true }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const vm = useChatThread(kind, id, me, visible);
  const list = useRef<FlatList<ChatRow>>(null);
  const [photos, setPhotos] = useState<OpenPhotos | null>(null);
  /** Newest message when the user scrolled up. Null = the user is at the bottom. */
  const [awayFrom, setAwayFrom] = useState<string | null>(null);
  const { rows, send, retry, hideUnread, pinned, pin, edit, remove } = vm;
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const endEdit = useCallback(() => setEditing(null), []);
  const [menuFor, setMenuFor] = useState<ChatMessage | null>(null);
  const closeMenu = useCallback(() => setMenuFor(null), []);
  const unpin = useCallback((m: ChatMessage) => pin(m, false), [pin]);
  const pinnedIds = useMemo(() => new Set(pinned.map(m => m.id)), [pinned]);
  const newest = rows[0]?.key ?? '';

  // Jumps, no scrolling through all messages in between
  const toBottom = useCallback(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    setAwayFrom(null);
  }, []);

  // Seen once, then the "New messages" line goes away
  const [lineSeen, setLineSeen] = useState(false);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { key: string }[] }) => {
    if (viewableItems.some(v => v.key === 'unread')) {
      setLineSeen(true);
    }
  }, []);
  useEffect(() => {
    if (!lineSeen || !visible) {
      return undefined;
    }
    const timer = setTimeout(hideUnread, UNREAD_LINE_MS);
    return () => clearTimeout(timer);
  }, [lineSeen, visible, hideUnread]);

  const onSend = useCallback(
    (text: string, files: ChatFile[], mentions: ChatMention[]) => {
      send(text, files, mentions);
      toBottom();
    },
    [send, toBottom],
  );

  const openFile = useCallback((f: ChatFile, all: ChatFile[]) => {
    if (f.kind === 'image') {
      setPhotos({ photos: all, index: all.indexOf(f) });
    } else if (/^https?:/i.test(f.uri)) {
      Linking.openURL(f.uri).catch(() => AppAlert.show('Could not open the file', f.name));
    } else {
      AppAlert.show(f.name, 'This file is only on this phone. It can be opened here when it comes from the server.');
    }
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ChatRow }) => {
      if ('day' in item) {
        return <Text style={styles.day}>{item.day}</Text>;
      }
      if ('unread' in item) {
        return (
          <View style={styles.newRow}>
            <View style={styles.newLine} />
            <Text style={styles.newText}>New messages</Text>
            <View style={styles.newLine} />
          </View>
        );
      }
      return <MessageBubble message={item.message} me={me} showSender={kind !== 'person'} showToAll={kind === 'branch'} first={item.first} last={item.last} pinned={pinnedIds.has(item.message.id)} onRetry={retry} onMenu={setMenuFor} onOpenFile={openFile} />;
    },
    [styles, me, kind, retry, openFile, pinnedIds],
  );

  const empty = rows.length === 0;
  const waiting = awayFrom === null ? 0 : countNewer(rows, awayFrom, me);
  return (
    <View style={styles.flex}>
      <ChatBackground />
      <PinnedBar pinned={pinned} me={me} onUnpin={unpin} />
      {vm.error && !empty ? <Text style={styles.banner} accessibilityLiveRegion="polite">{vm.error}</Text> : null}
      {!empty ? (
        <View style={styles.flex}>
          <FlatList
            ref={list}
            data={rows}
            keyExtractor={r => r.key}
            renderItem={renderItem}
            inverted
            style={styles.flex}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onScroll={e => {
              const away = e.nativeEvent.contentOffset.y > AWAY_PX;
              if (away !== (awayFrom !== null)) {
                setAwayFrom(away ? newest : null);
              }
            }}
            scrollEventThrottle={64}
            onViewableItemsChanged={onViewable}
            onEndReached={vm.loadOlder}
            onEndReachedThreshold={0.5}
            maintainVisibleContentPosition={{ minIndexForVisible: 1, autoscrollToTopThreshold: 80 }}
            ListFooterComponent={
              vm.loadingOlder ? (
                <ActivityIndicator color={colors.primary} style={styles.older} />
              ) : vm.olderFailed ? (
                <Pressable onPress={vm.loadOlder} accessibilityRole="button" style={styles.older}>
                  <Text style={styles.retry}>Could not load older messages. Tap to try again.</Text>
                </Pressable>
              ) : !vm.hasMore ? (
                <Text style={styles.start}>This is the start of the chat</Text>
              ) : undefined
            }
          />
          {awayFrom !== null ? (
            <Pressable onPress={toBottom} accessibilityRole="button" accessibilityLabel={waiting ? `${waiting} new messages. Go to the newest` : 'Go to the newest message'} style={styles.down}>
              <ChevronDownIcon color={colors.link} size={24} />
              {waiting ? <Text style={styles.downBadge}>{badgeText(waiting)}</Text> : null}
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.center}>
          {vm.error ? (
            <>
              <Text style={styles.errorText}>{vm.error}</Text>
              <AppButton title="Retry" onPress={vm.refresh} />
            </>
          ) : vm.loaded ? (
            <>
              <View style={styles.emptyIcon}><ChatIcon color={colors.primary} size={44} /></View>
              <Text style={styles.emptyText}>{emptyText}</Text>
              {/* Not for all branches: one wrong tap would reach the whole company */}
              {kind === 'all' ? null : (
                <Pressable onPress={() => onSend('👋', [], [])} accessibilityRole="button" accessibilityLabel="Send a wave" style={styles.wave}>
                  <Text style={styles.waveText}>👋  Say hello</Text>
                </Pressable>
              )}
            </>
          ) : (
            <ActivityIndicator size="large" color={colors.primary} />
          )}
        </View>
      )}
      <Composer placeholder={placeholder} hint={hint} visible={visible} branchId={kind === 'branch' ? id : null} onSend={onSend} editing={editing} onEdit={edit} onEditEnd={endEdit} />
      <MessageMenu message={menuFor} pinned={menuFor !== null && pinnedIds.has(menuFor.id)} onEdit={setEditing} onPin={pin} onDelete={remove} onClose={closeMenu} />
      <PhotoViewer open={photos} onClose={() => setPhotos(null)} />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
    emptyIcon: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    emptyText: { fontSize: 14.5, lineHeight: 21, color: c.textSecondary, textAlign: 'center' },
    wave: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 22, backgroundColor: c.surface },
    waveText: { fontSize: 14.5, fontWeight: '700', color: c.link },
    errorText: { fontSize: 14, color: c.error, textAlign: 'center' },
    banner: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13, color: c.error, backgroundColor: c.errorBackground },
    list: { paddingHorizontal: 10, paddingVertical: 12 },
    older: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    retry: { fontSize: 13, fontWeight: '700', color: c.link },
    start: { paddingVertical: 14, fontSize: 12.5, textAlign: 'center', color: c.textSecondary },
    day: { alignSelf: 'center', marginTop: 14, marginBottom: 4, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 14, overflow: 'hidden', fontSize: 12, fontWeight: '700', color: c.textSecondary, backgroundColor: c.surface },
    newRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginBottom: 2 },
    newLine: { flex: 1, height: 1, backgroundColor: c.link, opacity: 0.35 },
    newText: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', fontSize: 12, fontWeight: '800', color: c.primarySoftText, backgroundColor: c.primarySoft },
    down: { position: 'absolute', right: 14, bottom: 14, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, elevation: 5, shadowColor: c.shadow, shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
    downBadge: { position: 'absolute', top: -7, minWidth: 22, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 11, overflow: 'hidden', fontSize: 11, fontWeight: '800', textAlign: 'center', color: c.buttonText, backgroundColor: c.primary },
  });

export default memo(ChatThread);
