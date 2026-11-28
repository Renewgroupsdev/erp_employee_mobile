import React, { memo, useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { AccessDeniedView } from '../../../core/permissions';
import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { MainTabParamList } from '../../../navigation/types';
import DashboardBackdrop from '../../branchManager/view/components/DashboardBackdrop';
import SideMenu from '../../branchManager/view/components/SideMenu';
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
 * What is shown comes from the DashboardConfig, filtered by the user's permissions.
 */
const DashboardScreen = ({ config }: Props) => {
  const vm = useDashboardViewModel(config);
  const styles = useThemedStyles(makeStyles);

  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const route = useRoute();

  const goToTab = useCallback(
    (tabKey: string) => {
      vm.closeMenu();
      if (tabKey !== route.name) {
        navigation.navigate(tabKey);
      }
    },
    [vm, navigation, route.name],
  );

  // Nothing in this dashboard is allowed for the user
  if (vm.widgets.length === 0) {
    return <AccessDeniedView message="You do not have access to this dashboard." />;
  }

  return (
    <DashboardContext.Provider value={vm}>
      <View style={styles.screen}>
        {/* Decorative brand backdrop behind everything */}
        <DashboardBackdrop />

        <DashboardHeader
          onMenu={vm.openMenu}
          showNotifications={vm.canOpenNotifications}
          unreadCount={vm.unreadCount}
          onNotifications={vm.openNotifications}
        >
          <DashboardRenderer placement="header" />
        </DashboardHeader>

        {/* Content (fills the rest) */}
        <View style={styles.content}>
          <DashboardRenderer placement="fixed" />

          {/* Grid area = space left above the tab bar; only this scrolls */}
          <ScrollView
            style={styles.gridArea}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={vm.loading} onRefresh={vm.reload} />}
          >
            <DashboardRenderer placement="scroll" />
          </ScrollView>
        </View>

        {/* Drawer */}
        <SideMenu
          visible={vm.menuOpen}
          manager={vm.identity}
          initials={vm.initials}
          activeTab={route.name}
          onClose={vm.closeMenu}
          onNavigate={goToTab}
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
  });

export default memo(DashboardScreen);
