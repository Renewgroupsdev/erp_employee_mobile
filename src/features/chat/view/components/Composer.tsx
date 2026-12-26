import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../../shared/alert';
import { CheckIcon, CloseIcon } from '../../../../shared/icons/Icons';
import { AttachmentIcon, SendIcon } from '../../../gmail/view/components/GmailIcons';
import { ChatFile, ChatMention, ChatMessage, MAX_MESSAGE_CHARS } from '../../model/chat.types';
import { previewText, sizeText } from '../../model/chat.utils';
import { removeBefore } from '../../model/emoji';
import { findPeople, insertTag, tagQuery, tagsIn } from '../../model/mentions';
import { FileSource, pickChatFiles } from '../../service/chatFiles';
import { useTagPeople } from '../../viewmodel/useTagPeople';
import { CameraIcon, DocumentIcon, EditIcon, GalleryIcon, KeyboardIcon, SmileIcon } from './ChatIcons';
import EmojiPanel from './EmojiPanel';
import GradientFill from './GradientFill';
import PersonAvatar from './PersonAvatar';

interface Props {
  placeholder: string;
  hint: string;
  /** False while another tab covers the chat */
  visible: boolean;
  /** Group chat: people of this branch can be tagged with @. Null = no tagging. */
  branchId: string | null;
  onSend: (text: string, files: ChatFile[], mentions: ChatMention[]) => void;
  /** This sent message is being changed. Null = writing a new one. */
  editing: ChatMessage | null;
  onEdit: (m: ChatMessage, text: string, mentions: ChatMention[]) => void;
  /** Saved or cancelled */
  onEditEnd: () => void;
}

const SOURCES: readonly { key: FileSource; label: string; Icon: typeof CameraIcon; color: string }[] = [
  { key: 'camera', label: 'Camera', Icon: CameraIcon, color: '#C2410C' },
  { key: 'gallery', label: 'Gallery', Icon: GalleryIcon, color: '#7C3AED' },
  { key: 'document', label: 'Document', Icon: DocumentIcon, color: '#0D6EB8' },
];

/** Text box with emojis, attachments and the send button */
const Composer = ({ placeholder, hint, visible, branchId, onSend, editing, onEdit, onEditEnd }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<ChatFile[]>([]);
  const [panel, setPanel] = useState<'emoji' | 'attach' | null>(null);
  const [picking, setPicking] = useState(false);
  /** Where the next emoji or tag goes */
  const cursor = useRef(0);
  const [cursorAt, setCursorAt] = useState(0);
  const moveTo = useCallback((next: number) => {
    cursor.current = next;
    setCursorAt(next);
  }, []);

  // ---- @ tagging ----
  const { people, load: loadPeople } = useTagPeople(branchId);
  const query = branchId ? tagQuery(text, cursorAt) : null;
  useEffect(() => {
    if (query !== null) {
      loadPeople();
    }
  }, [query, loadPeople]);
  const found = query === null ? [] : findPeople(people, query);

  useEffect(() => {
    if (!visible) {
      setPanel(null);
    }
  }, [visible]);

  // Back closes the panel first
  useEffect(() => {
    if (!panel) {
      return undefined;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setPanel(null);
      return true;
    });
    return () => sub.remove();
  }, [panel]);

  const toggle = (next: 'emoji' | 'attach') => {
    if (panel === next) {
      setPanel(null);
      if (next === 'emoji') {
        input.current?.focus();
      }
    } else {
      Keyboard.dismiss();
      setPanel(next);
    }
  };

  const latestText = useRef(text);
  latestText.current = text;
  const edit = useCallback((next: { text: string; at: number }) => {
    if (next.text.length <= MAX_MESSAGE_CHARS) {
      latestText.current = next.text; // two fast taps: the second one must see the first
      moveTo(next.at);
      setText(next.text);
    }
  }, [moveTo]);

  /** What the user was writing before the edit. It comes back afterwards. */
  const draft = useRef<string | null>(null);
  useEffect(() => {
    if (!editing) {
      if (draft.current !== null) {
        edit({ text: draft.current, at: draft.current.length });
        draft.current = null;
      }
      return undefined;
    }
    draft.current ??= latestText.current;
    setPanel(null);
    edit({ text: editing.text, at: editing.text.length });
    const focus = setTimeout(() => input.current?.focus(), 350); // the menu must be gone first
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onEditEnd();
      return true;
    });
    return () => {
      clearTimeout(focus);
      back.remove();
    };
  }, [editing, edit, onEditEnd]);

  const tag = (name: string) => {
    const next = insertTag(latestText.current, cursor.current, name);
    edit(next);
    // The phone would leave the cursor behind the "@" when there is text after it
    requestAnimationFrame(() => input.current?.setSelection(next.at, next.at));
  };
  const addEmoji = useCallback(
    (e: string) => {
      const t = latestText.current;
      const at = Math.min(cursor.current, t.length);
      edit({ text: t.slice(0, at) + e + t.slice(at), at: at + e.length });
    },
    [edit],
  );
  const backspace = useCallback(() => edit(removeBefore(latestText.current, Math.min(cursor.current, latestText.current.length))), [edit]);

  const attach = async (source: FileSource) => {
    setPicking(true);
    try {
      const picked = await pickChatFiles(source, files.length);
      if (picked.length) {
        setFiles(old => [...old, ...picked]);
        setPanel(null);
      }
    } catch (e) {
      AppAlert.show('File not added', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setPicking(false);
    }
  };

  const body = text.trim();
  const canSend = (body !== '' || (editing ? editing.files ?? [] : files).length > 0) && !picking;
  const send = () => {
    if (editing) {
      if (body !== editing.text) {
        // People tagged before stay tagged, also when the list of people is not loaded
        onEdit(editing, body, tagsIn(body, [...people, ...(editing.mentions ?? [])]));
      }
      onEditEnd();
      return;
    }
    onSend(body, files, tagsIn(body, people));
    edit({ text: '', at: 0 });
    setFiles([]);
  };

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom + 8 }]}>
      {found.length ? (
        <ScrollView style={styles.people} keyboardShouldPersistTaps="always">
          {found.map(p => (
            <Pressable key={p.id} onPress={() => tag(p.name)} accessibilityRole="button" accessibilityLabel={`Tag ${p.name}`} style={({ pressed }) => [styles.person, pressed && styles.personOn]}>
              <PersonAvatar id={p.id} name={p.name} size={34} />
              <Text style={styles.personName} numberOfLines={1}>{p.name}</Text>
              <Text style={styles.docSize} numberOfLines={1}>{p.role}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {editing ? (
        <View style={styles.editing}>
          <EditIcon color={colors.link} size={20} />
          <View style={styles.flex}>
            <Text style={styles.editTitle}>Edit message</Text>
            <Text style={styles.docSize} numberOfLines={1}>{previewText(editing)}</Text>
          </View>
          <Pressable onPress={onEditEnd} accessibilityRole="button" accessibilityLabel="Cancel edit" style={styles.icon}>
            <CloseIcon color={colors.textSecondary} size={20} />
          </Pressable>
        </View>
      ) : null}

      {files.length && !editing ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.tray}>
          {files.map((f, i) => (
            <View key={`${f.uri}-${i}`} style={styles.item}>
              {f.kind === 'image' ? (
                <Image source={{ uri: f.uri }} style={styles.thumb} />
              ) : (
                <View style={styles.doc}>
                  <DocumentIcon color={colors.link} size={24} />
                  <View style={styles.shrink}>
                    <Text style={styles.docName} numberOfLines={1} ellipsizeMode="middle">{f.name}</Text>
                    <Text style={styles.docSize}>{sizeText(f.size)}</Text>
                  </View>
                </View>
              )}
              <Pressable onPress={() => setFiles(old => old.filter(x => x !== f))} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${f.name}`} style={styles.remove}>
                <CloseIcon color="#FFFFFF" size={13} strokeWidth={3} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.row}>
        <View style={styles.box}>
          <Pressable onPress={() => toggle('emoji')} accessibilityRole="button" accessibilityLabel={panel === 'emoji' ? 'Show keyboard' : 'Emojis'} style={styles.icon}>
            {panel === 'emoji' ? <KeyboardIcon color={colors.link} size={24} /> : <SmileIcon color={colors.textSecondary} size={25} />}
          </Pressable>
          <TextInput
            ref={input}
            style={styles.input}
            value={text}
            onChangeText={setText}
            onSelectionChange={e => {
              if (input.current?.isFocused()) {
                moveTo(e.nativeEvent.selection.end);
              }
            }}
            onFocus={() => setPanel(null)}
            placeholder={placeholder}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Message"
            maxLength={MAX_MESSAGE_CHARS}
            multiline
          />
          {editing ? null : <Pressable onPress={() => toggle('attach')} accessibilityRole="button" accessibilityLabel="Attach" style={styles.icon}>
            <AttachmentIcon color={panel === 'attach' ? colors.link : colors.textSecondary} size={23} />
          </Pressable>}
        </View>
        <Pressable onPress={send} disabled={!canSend} accessibilityRole="button" accessibilityLabel={editing ? 'Save changes' : 'Send message'} style={({ pressed }) => [styles.send, (!canSend || pressed) && styles.dim]}>
          <GradientFill />
          {editing ? <CheckIcon color={colors.onPrimary} size={24} /> : <SendIcon color={colors.onPrimary} size={22} />}
        </Pressable>
      </View>

      {panel === null ? <Text style={styles.hint} numberOfLines={1}>{hint}</Text> : null}
      {panel === 'emoji' ? <EmojiPanel onPick={addEmoji} onBackspace={backspace} /> : null}
      {panel === 'attach' ? (
        <View style={styles.sources}>
          {picking ? <ActivityIndicator size="large" color={colors.primary} /> : SOURCES.map(({ key, label, Icon, color }) => (
            <Pressable key={key} onPress={() => attach(key)} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.source, pressed && styles.dim]}>
              <View style={[styles.sourceIcon, { backgroundColor: color }]}><Icon color="#FFFFFF" size={26} /></View>
              <Text style={styles.sourceText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    shrink: { flexShrink: 1 },
    editing: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8, paddingLeft: 14, borderRadius: 14, backgroundColor: c.primarySoft },
    editTitle: { fontSize: 13, fontWeight: '800', color: c.link },
    dim: { opacity: 0.45 },
    wrap: { paddingHorizontal: 10, paddingTop: 8, backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, elevation: 12, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: -3 } },
    // About four people, more scroll
    people: { flexGrow: 0, maxHeight: 212, marginBottom: 6 },
    person: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 8, borderRadius: 14 },
    personOn: { backgroundColor: c.primarySoft },
    personName: { flex: 1, fontSize: 15, fontWeight: '700', color: c.text },
    tray: { gap: 12, paddingTop: 8, paddingBottom: 10, paddingHorizontal: 4 },
    item: { height: 68 },
    thumb: { width: 68, height: 68, borderRadius: 14, backgroundColor: c.mutedChip },
    doc: { flexDirection: 'row', alignItems: 'center', gap: 8, width: 180, height: 68, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.primarySoft },
    docName: { fontSize: 13, fontWeight: '700', color: c.text },
    docSize: { marginTop: 2, fontSize: 12, color: c.textSecondary },
    remove: { position: 'absolute', top: -7, right: -7, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.surface, alignItems: 'center', justifyContent: 'center', backgroundColor: '#475569' },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    box: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderRadius: 25, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground },
    icon: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
    input: { flex: 1, minHeight: 48, maxHeight: 124, paddingHorizontal: 0, paddingTop: 13, paddingBottom: 11, fontSize: 15.5, color: c.text },
    send: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    hint: { marginTop: 5, fontSize: 11.5, textAlign: 'center', color: c.textSecondary },
    sources: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', height: 130 },
    source: { alignItems: 'center', gap: 8, minWidth: 80 },
    sourceIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
    sourceText: { fontSize: 13, fontWeight: '600', color: c.text },
  });

export default memo(Composer);
