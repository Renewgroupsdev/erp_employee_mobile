import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert/AppAlert';
import { AppButton } from '../../../shared/components';
import { GmailMessageDetail } from '../model/gmail.types';
import { GmailApi, GmailApiError } from '../service/gmailApi';
import { GmailChanges } from '../service/gmailChanges';
import GmailAvatar from './components/GmailAvatar';
import { BackIcon, TrashIcon } from './components/GmailIcons';

const fullDate = (ms: number) =>
  ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';

/** Opened email: header details + text body. Can be moved to Trash, or out of it. */
const GmailDetailScreen = ({ route }: ScreenProps<'GmailDetail'>) => {
  const { message } = route.params;
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();

  const [detail, setDetail] = useState<GmailMessageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDetail(await GmailApi.getDetail(message.id));
    } catch (e) {
      setError(e instanceof GmailApiError || e instanceof Error ? e.message : 'Could not open this email.');
    } finally {
      setLoading(false);
    }
  }, [message.id]);

  useEffect(() => {
    load();
  }, [load]);

  const m = detail ?? message;
  const inTrash = message.labelIds.includes('TRASH');

  const move = useCallback(async () => {
    setMoving(true);
    try {
      await (inTrash ? GmailApi.restore(message.id) : GmailApi.trash(message.id));
      GmailChanges.removed(message.id);
      NavigationService.goBack();
    } catch (e) {
      setMoving(false);
      AppAlert.show(
        inTrash ? 'Could not restore' : 'Could not move to Trash',
        e instanceof Error ? e.message : 'Please try again.',
      );
    }
  }, [inTrash, message.id]);

  return (
    <View style={styles.screen}>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => NavigationService.goBack()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <BackIcon color={colors.text} />
        </Pressable>
        <Pressable
          onPress={move}
          disabled={moving}
          accessibilityRole="button"
          accessibilityLabel={inTrash ? 'Restore from Trash' : 'Move to Trash'}
          style={[styles.back, inTrash && styles.restore, moving && styles.dim]}
        >
          {inTrash ? <Text style={styles.restoreText}>Restore</Text> : <TrashIcon color={colors.text} />}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subject} selectable>{m.subject}</Text>

        <View style={styles.sender}>
          <GmailAvatar name={m.fromName} seed={m.fromEmail} size={44} />
          <View style={styles.senderText}>
            <Text style={styles.name} numberOfLines={1}>{m.fromName}</Text>
            <Text style={styles.meta} numberOfLines={1}>{m.fromEmail}</Text>
          </View>
          <Text style={styles.meta}>{fullDate(m.dateMs)}</Text>
        </View>

        {m.to ? <Text style={styles.meta} selectable>To: {m.to}</Text> : null}
        {detail?.cc ? <Text style={styles.meta} selectable>Cc: {detail.cc}</Text> : null}

        <View style={styles.divider} />

        {loading ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : null}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <AppButton title="Retry" onPress={load} />
          </View>
        ) : null}
        {detail ? (
          <Text style={styles.body} selectable>
            {detail.body || '(no content)'}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    bar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingBottom: 4, backgroundColor: c.surface },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    restore: { width: undefined, paddingHorizontal: 12 },
    restoreText: { fontSize: 15, fontWeight: '700', color: c.primary },
    dim: { opacity: 0.4 },
    content: { padding: 16, paddingBottom: 40, gap: 10 },
    subject: { fontSize: 22, fontWeight: '700', color: c.text, lineHeight: 28 },
    sender: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
    senderText: { flex: 1 },
    name: { fontSize: 15, fontWeight: '700', color: c.text },
    meta: { fontSize: 12, color: c.textSecondary },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginVertical: 6 },
    loader: { marginTop: 24 },
    body: { fontSize: 15, lineHeight: 23, color: c.text },
    errorBox: { gap: 12, alignItems: 'center', paddingVertical: 16 },
    errorText: { fontSize: 14, color: c.error, textAlign: 'center' },
  });

export default memo(GmailDetailScreen);
