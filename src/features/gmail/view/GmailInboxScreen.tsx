import React, { memo, useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { AppButton } from '../../../shared/components';
import { GmailMessage } from '../model/gmail.types';
import { useGmailInbox } from '../viewmodel/useGmailInbox';
import GmailAccountSheet from './components/GmailAccountSheet';
import GmailCategoryTabs from './components/GmailCategoryTabs';
import GmailEmailItem from './components/GmailEmailItem';
import GmailHeader from './components/GmailHeader';

const keyOf = (m: GmailMessage) => m.id;

/** In-app Gmail inbox (read list, star, search, categories, accounts). Detail view comes later. */
const GmailInboxScreen = () => {
  const vm = useGmailInbox();
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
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
          {searching ? `No emails match "${vm.search}".` : 'There are no emails in this tab.'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <GmailHeader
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
          {!searching ? <GmailCategoryTabs value={vm.category} onChange={vm.setCategory} /> : (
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
            contentContainerStyle={vm.messages.length === 0 ? styles.emptyGrow : undefined}
            initialNumToRender={10}
            windowSize={9}
            removeClippedSubviews
            keyboardShouldPersistTaps="handled"
          />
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
    searchBar: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.textSecondary, backgroundColor: c.surface },
    banner: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: c.error, backgroundColor: c.errorBackground },
  });

export default memo(GmailInboxScreen);
