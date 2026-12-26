import React, { memo, useCallback, useRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useCan } from '../../../core/access/accessStore';
import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { CHAT_AVAILABLE, CHAT_USES_MOCK } from '../../chat/service/chatService';
import ChatFab, { CHAT_FAB_SPACE } from '../../chat/view/components/ChatFab';
import { getModule, HOME_KEY } from '../../modules/model/modules';
import DashboardBackdrop from '../components/common/DashboardBackdrop';
import { AppAlert } from '../../../shared/alert';
import SideMenu from '../components/common/SideMenu';
import DashboardHeader from '../components/DashboardHeader';
import DashboardRenderer from '../components/DashboardRenderer';
import { DashboardConfig } from '../types/DashboardTypes';
import { DashboardContext } from '../viewmodel/DashboardContext';
import { useDashboardViewModel } from '../viewmodel/useDashboardViewModel';

interface Props {
  config: DashboardConfig;
}

/**
 * THE dashboard screen for every role.
 * Header + fixed widgets stay in place. Only the "scroll" widgets scroll,
 * and they always end above the bottom tab bar.
 * What is shown comes from the DashboardConfig.
 */
const DashboardScreen = ({ config }: Props) => {
  const vm = useDashboardViewModel(config);
  const styles = useThemedStyles(makeStyles);

  // Drawer: Home stays on the dashboard, every other item opens its screen.
  // The screen opens AFTER the drawer has closed: two animations at once caused a pause and flicker.
  const pending = useRef<(() => void) | null>(null);

  const goToMenu = useCallback(
    (menuKey: string) => {
      if (menuKey !== HOME_KEY) {
        const target = getModule(menuKey);
        pending.current = () =>
          target?.route
            ? (NavigationService.navigate as (route: string, params?: object) => void)(
                Routes[target.route],
                // `at` makes every tap a new param value, so the same tab can be opened again
                target.tab ? { tab: target.tab, at: Date.now() } : undefined,
              )
            : target?.endpoint
              ? NavigationService.navigate(Routes.Module, { moduleKey: menuKey })
              : // no screen and no API yet
                AppAlert.show(target?.label ?? 'Coming soon', 'Coming soon. This screen is not available yet.');
      }
      vm.closeMenu();
    },
    [vm],
  );

  const openGmail = useCallback(() => NavigationService.navigate(Routes.GmailInbox), []);

  const openChat = useCallback(() => NavigationService.navigate(Routes.Chat), []);
  // The backend does not send this permission yet, so it is not asked for while chat uses test data
  const mayChat = useCan('chat.view');
  const showChat = CHAT_AVAILABLE && (CHAT_USES_MOCK || mayChat);

  const onMenuClosed = useCallback(() => {
    const go = pending.current;
    pending.current = null;
    go?.();
  }, []);

  return (
    <DashboardContext.Provider value={vm}>
      <View style={styles.screen}>
        {/* Decorative brand backdrop behind everything */}
        <DashboardBackdrop />

        <DashboardHeader
          onMenu={vm.openMenu}
          unreadCount={vm.unreadCount}
          onNotifications={vm.openNotifications}
          onMail={openGmail}
        >
          <DashboardRenderer placement="header" />
        </DashboardHeader>

        {/* Content (fills the rest) */}
        <View style={styles.content}>
          <DashboardRenderer placement="fixed" />

          {/* Grid area = space left above the tab bar; only this scrolls */}
          <ScrollView
            style={styles.gridArea}
            contentContainerStyle={[styles.grid, showChat && styles.fabSpace]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={vm.loading} onRefresh={vm.reload} />}
          >
            <DashboardRenderer placement="scroll" />
          </ScrollView>
        </View>

        {showChat ? <ChatFab onPress={openChat} /> : null}

        {/* Drawer */}
        <SideMenu
          visible={vm.menuOpen}
          manager={vm.identity}
          initials={vm.initials}
          activeTab={HOME_KEY}
          onClose={vm.closeMenu}
          onNavigate={goToMenu}
          onClosed={onMenuClosed}
          onLogout={vm.logout}
        />

        <DashboardRenderer placement="overlay" />
      </View>
    </DashboardContext.Provider>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.backdropBottom }, // fallback under the backdrop

    /* Content: fills everything between header and tab bar */
    content: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 16, // gap above the tab bar
      gap: 18,
    },
    gridArea: {
      flex: 1, // exactly the remaining height above the tab bar
      minHeight: 0,
      marginHorizontal: -8, // room for tile shadows
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      paddingHorizontal: 8,
      paddingTop: 4,
      paddingBottom: 14,
    },
    fabSpace: { paddingBottom: CHAT_FAB_SPACE },
  });

export default memo(DashboardScreen);
