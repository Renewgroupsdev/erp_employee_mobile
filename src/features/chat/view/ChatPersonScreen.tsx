import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import { toApiError } from '../../../core/api';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { ScreenProps } from '../../../navigation/types';
import { AppButton } from '../../../shared/components';
import { ChatService } from '../service/chatService';
import { useChatAccess } from '../viewmodel/useChatAccess';
import ChatHeader from './components/ChatHeader';
import ChatThread from './components/ChatThread';
import PersonAvatar from './components/PersonAvatar';

/** Personal chat with one person */
const ChatPersonScreen = ({ route }: ScreenProps<'ChatPerson'>) => {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppThemeContext();
  const { person } = route.params;
  const { viewMembers: allowed } = useChatAccess();
  const [loadedMe, setLoadedMe] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const me = route.params.me ?? loadedMe;

  // Opened from a notification: ask the server who the logged-in user is in the chat
  const load = useCallback(() => {
    setError(null);
    ChatService.home().then(
      home => setLoadedMe(home.me),
      e => setError(toApiError(e).message),
    );
  }, []);
  const missing = !me;
  useEffect(() => {
    if (missing) {
      load();
    }
  }, [missing, load]);

  const state = person.online === undefined ? '' : person.online ? 'Online' : 'Offline';
  return (
    <View style={styles.screen}>
      <ChatHeader
        avatar={<PersonAvatar id={person.id} name={person.name} online={person.online} />}
        title={person.name}
        subtitle={[person.role, state].filter(Boolean).join(' • ')}
        onClose={NavigationService.goBack}
      />
      {!allowed ? (
        <View style={styles.center}><Text style={styles.message}>You have no personal chats. Please use the branch group chat.</Text></View>
      ) : me ? (
        <KeyboardAvoidingView behavior="padding" style={styles.flex}>
          <ChatThread
            key={`${me}|${person.id}`}
            kind="person"
            id={person.id}
            me={me}
            placeholder={`Message ${person.name}…`}
            hint={`Only you and ${person.name} can read this`}
            emptyText={`No messages yet. Say hello to ${person.name}!`}
          />
        </KeyboardAvoidingView>
      ) : (
        <View style={styles.center}>
          {error ? (
            <>
              <Text style={styles.error}>{error}</Text>
              <AppButton title="Retry" onPress={load} />
            </>
          ) : (
            <ActivityIndicator size="large" color={colors.primary} />
          )}
        </View>
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.subtleBackground },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    message: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    error: { fontSize: 14, color: c.error, textAlign: 'center' },
  });

export default memo(ChatPersonScreen);
