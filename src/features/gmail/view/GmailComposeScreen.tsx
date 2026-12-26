import React, { memo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppButton } from '../../../shared/components';
import { CloseIcon } from '../../../shared/icons/Icons';
import { sizeText } from '../service/gmailFiles';
import { ComposeField, useGmailCompose } from '../viewmodel/useGmailCompose';
import { AttachmentIcon, BackIcon, SendIcon, TrashIcon } from './components/GmailIcons';

const BUSY_TEXT = { sending: 'Sending…', saving: 'Saving draft…', deleting: 'Deleting…', attaching: 'Adding files…' };

/** Write a new email, or finish a saved draft */
const GmailComposeScreen = ({ route }: ScreenProps<'GmailCompose'>) => {
  const vm = useGmailCompose(route.params?.draft);
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [showCc, setShowCc] = useState(false);

  const { draft, busy } = vm;
  const ready = !vm.loading && !vm.loadError;
  const editable = busy === null && !draft.locked;
  const ccOpen = showCc || draft.cc !== '' || draft.bcc !== '';

  const address = (field: ComposeField, label: string) => (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={draft[field]}
        onChangeText={t => vm.setField(field, t)}
        editable={editable}
        autoFocus={field === 'to' && !vm.isDraft}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
      />
      {field === 'to' && !ccOpen && editable ? (
        <Pressable onPress={() => setShowCc(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add Cc and Bcc" style={styles.cc}>
          <Text style={styles.ccText}>Cc/Bcc</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={vm.close} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="Back" style={styles.btn}>
          <BackIcon color={colors.text} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {busy ? BUSY_TEXT[busy] : vm.isDraft ? 'Draft' : 'New email'}
        </Text>
        {ready ? (
          <>
            {draft.locked ? null : (
              <Pressable onPress={vm.addFiles} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="Attach files" style={[styles.btn, busy && styles.dim]}>
                <AttachmentIcon color={colors.text} size={22} />
              </Pressable>
            )}
            <Pressable onPress={vm.discard} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="Discard draft" style={[styles.btn, busy && styles.dim]}>
              <TrashIcon color={colors.text} />
            </Pressable>
            <Pressable onPress={vm.send} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="Send email" style={styles.btn}>
              {busy ? <ActivityIndicator color={colors.primary} /> : <SendIcon color={colors.primary} size={24} />}
            </Pressable>
          </>
        ) : null}
      </View>

      {vm.loading ? <ActivityIndicator style={styles.center} size="large" color={colors.primary} /> : null}
      {vm.loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{vm.loadError}</Text>
          <AppButton title="Retry" onPress={vm.load} />
        </View>
      ) : null}

      {ready ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {vm.error ? <Text style={styles.banner} accessibilityLiveRegion="polite">{vm.error}</Text> : null}
          {draft.locked ? (
            <Text style={styles.notice}>
              This draft has links or pictures, so it cannot be edited here. You can send it as it is, or edit it in Gmail.
            </Text>
          ) : null}
          {address('to', 'To')}
          {ccOpen ? address('cc', 'Cc') : null}
          {ccOpen ? address('bcc', 'Bcc') : null}
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              value={draft.subject}
              onChangeText={t => vm.setField('subject', t)}
              editable={editable}
              placeholder="Subject"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Subject"
            />
          </View>
          {draft.files.length > 0 ? (
            <ScrollView style={styles.files} keyboardShouldPersistTaps="handled">
              {draft.files.map(f => (
                <View key={f.key} style={styles.file}>
                  <AttachmentIcon color={colors.textSecondary} size={18} />
                  <Text style={styles.fileName} numberOfLines={1} ellipsizeMode="middle">{f.name}</Text>
                  <Text style={styles.label}>{sizeText(f.size)}</Text>
                  {editable ? (
                    <Pressable onPress={() => vm.removeFile(f.key)} accessibilityRole="button" accessibilityLabel={`Remove ${f.name}`} style={styles.btn}>
                      <CloseIcon color={colors.textSecondary} size={18} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          ) : null}
          <TextInput
            style={[styles.body, { paddingBottom: insets.bottom + 16 }]}
            value={draft.body}
            onChangeText={t => vm.setField('body', t)}
            editable={editable}
            placeholder="Write your email"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="Email text"
            multiline
            textAlignVertical="top"
          />
        </KeyboardAvoidingView>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    flex: { flex: 1 },
    bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 4 },
    btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    dim: { opacity: 0.4 },
    title: { flex: 1, fontSize: 18, fontWeight: '700', color: c.text },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    errorText: { fontSize: 14, color: c.error, textAlign: 'center' },
    banner: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.error, backgroundColor: c.errorBackground },
    notice: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.primarySoftText, backgroundColor: c.primarySoft },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 52,
      paddingHorizontal: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    label: { minWidth: 28, fontSize: 14, color: c.textSecondary },
    input: { flex: 1, minHeight: 48, fontSize: 15, color: c.text, paddingVertical: 0 },
    // About three files, more scroll: the text keeps its room
    files: { flexGrow: 0, maxHeight: 150, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border },
    file: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingLeft: 16, paddingRight: 8 },
    fileName: { flex: 1, fontSize: 14, color: c.text },
    cc: { minHeight: 44, justifyContent: 'center' },
    ccText: { fontSize: 13, fontWeight: '600', color: c.primary },
    body: { flex: 1, paddingHorizontal: 16, paddingTop: 14, fontSize: 15, lineHeight: 22, color: c.text },
  });

export default memo(GmailComposeScreen);
