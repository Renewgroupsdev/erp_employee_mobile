import React, { memo, useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { AppButton } from '../../../shared/components';
import { EditIcon } from '../../../shared/icons/Icons';
import { FOLDER_TITLE, GmailFolder, GmailMessage } from '../model/gmail.types';
import { useGmailInbox } from '../viewmodel/useGmailInbox';
import GmailAccountSheet from './components/GmailAccountSheet';
import GmailEmailItem from './components/GmailEmailItem';
import GmailFolderTabs from './components/GmailFolderTabs';
import GmailHeader from './components/GmailHeader';

const keyOf = (m: GmailMessage) => m.id;

const EMPTY_TEXT: Record<GmailFolder, string> = {
  primary: 'There are no emails in Primary.',
  starred: 'Tap the star on an email to keep it here.',
  drafts: 'Emails you started but did not send show here.',
  trash: 'Trash is empty. Gmail deletes emails here forever after 30 days.',
};

/** In-app Gmail: Primary, Starred, Drafts and Trash, search, accounts and the Compose button */
const GmailInboxScreen = () => {
  const vm = useGmailInbox();
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState(false);

  const renderItem = useCallback(
    ({ item }: { item: GmailMessage }) => (
      <GmailEmailItem message={item} onToggleStar={vm.toggleStar} onOpen={vm.openMessage} />
    ),
    [vm.toggleStar, vm.openMessage],
  );

  const goBack = useCallback(() => NavigationService.goBack(), []);

  const searching = vm.search.length > 0;
  const showList = vm.phase === 'ready';

  const empty = () => {
    if (vm.loading) {
      return <ActivityIndicator style={styles.center} size="large" color={colors.primary} />;
    }
    if (vm.error) {
      return (
        <View style={styles.center}>
          <Text style={styles.title}>Couldn't load email</Text>
          <Text style={styles.sub}>{vm.error}</Text>
          <AppButton title="Retry" onPress={vm.refresh} />
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <Text style={styles.title}>{searching ? 'No results' : 'Nothing here'}</Text>
        <Text style={styles.sub}>
          {searching ? `No emails match "${vm.search}".` : EMPTY_TEXT[vm.folder]}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <GmailHeader
        title={vm.folder === 'primary' ? 'Inbox' : FOLDER_TITLE[vm.folder]}
        account={vm.active}
        search={vm.search}
        refreshing={vm.refreshing || vm.loading}
        onBack={goBack}
        onSearch={vm.submitSearch}
        onClearSearch={vm.clearSearch}
        onRefresh={vm.refresh}
        onAccount={() => setSheet(true)}
      />

      {vm.phase === 'init' ? (
        <ActivityIndicator style={styles.center} size="large" color={colors.primary} />
      ) : null}

      {vm.phase === 'signedOut' || vm.phase === 'reauth' ? (
        <View style={styles.center}>
          <Text style={styles.title}>{vm.phase === 'reauth' ? 'Reconnect Google' : 'Connect your Gmail'}</Text>
          <Text style={styles.sub}>
            {vm.authMessage ?? 'Sign in with Google to see your inbox here. The app never sees your password.'}
          </Text>
          <AppButton title={vm.connecting ? 'Connecting…' : 'Connect Google account'} onPress={vm.connect} disabled={vm.connecting} />
        </View>
      ) : null}

      {showList ? (
        <>
          {!searching ? <GmailFolderTabs value={vm.folder} onChange={vm.setFolder} /> : (
            <Text style={styles.searchBar}>Results for "{vm.search}"</Text>
          )}
          {vm.error && vm.messages.length > 0 ? (
            <Text style={styles.banner} onPress={vm.dismissError} accessibilityRole="button">
              {vm.error}  (tap to dismiss)
            </Text>
          ) : null}
          <FlatList
            data={vm.messages}
            keyExtractor={keyOf}
            renderItem={renderItem}
            ListEmptyComponent={empty}
            ListFooterComponent={vm.loadingMore ? <ActivityIndicator style={styles.footer} color={colors.primary} /> : undefined}
            onEndReached={vm.hasMore ? vm.loadMore : undefined}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} colors={[colors.primary]} />}
            contentContainerStyle={vm.messages.length === 0 ? styles.emptyGrow : { paddingBottom: insets.bottom + 88 }}
            initialNumToRender={10}
            windowSize={9}
            removeClippedSubviews
            keyboardShouldPersistTaps="handled"
          />
          <Pressable
            onPress={vm.compose}
            accessibilityRole="button"
            accessibilityLabel="Compose email"
            style={({ pressed }) => [styles.compose, { bottom: insets.bottom + 20 }, pressed && styles.pressed]}
          >
            <EditIcon color={colors.buttonText} size={20} />
            <Text style={styles.composeText}>Compose</Text>
          </Pressable>
        </>
      ) : null}

      <GmailAccountSheet
        visible={sheet}
        accounts={vm.accounts}
        active={vm.active}
        busy={vm.connecting}
        onClose={() => setSheet(false)}
        onSwitch={vm.switchAccount}
        onAdd={vm.addAccount}
        onDisconnect={vm.disconnect}
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    emptyGrow: { flexGrow: 1 },
    title: { fontSize: 18, fontWeight: '700', color: c.text, textAlign: 'center' },
    sub: { fontSize: 14, color: c.textSecondary, textAlign: 'center', lineHeight: 20 },
    footer: { paddingVertical: 16 },
    compose: {
      position: 'absolute',
      right: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 52,
      paddingHorizontal: 20,
      borderRadius: 26,
      backgroundColor: c.buttonBackground,
      elevation: 4,
    },
    composeText: { fontSize: 15, fontWeight: '700', color: c.buttonText },
    pressed: { opacity: 0.85 },
    searchBar: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.textSecondary, backgroundColor: c.surface },
    banner: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.error, backgroundColor: c.errorBackground },
  });

export default memo(GmailInboxScreen);
