import React, { memo, ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { BellIcon, MenuIcon } from '../../../shared/icons/Icons';
import HeaderIconButton from '../../branchManager/view/components/HeaderIconButton';
import { cardShadow } from '../../branchManager/view/components/styleUtils';

interface Props {
  onMenu: () => void;
  /** No bell when the user cannot open notifications */
  showNotifications: boolean;
  unreadCount: number;
  onNotifications: () => void;
  /** Header widgets (e.g. the profile summary) */
  children?: ReactNode;
}

/**
 * Fixed white header: menu button, brand logo, notification bell,
 * then the dashboard's header widgets. Same look as before.
 */
const DashboardHeader = ({
  onMenu,
  showNotifications,
  unreadCount,
  onNotifications,
  children,
}: Props) => {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <HeaderIconButton Icon={MenuIcon} label="Open menu" onPress={onMenu} />

        <View style={styles.clinic}>
          <View style={styles.logoPlate}>
            <Image
              source={require('../../../../assets/images/app_logo/brand-logo-renew.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Renew+ Hair and Skin Care"
              accessibilityIgnoresInvertColors
            />
          </View>
        </View>

        {showNotifications ? (
          <HeaderIconButton
            Icon={BellIcon}
            label="Notifications"
            badge={unreadCount}
            onPress={onNotifications}
          />
        ) : (
          // keeps the logo centered
          <View style={styles.bellSpace} />
        )}
      </View>

      {children}
    </View>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    /* Header: white card with soft shadow, rounded bottom corners */
    header: {
      backgroundColor: c.surface,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 18,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      borderBottomWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      zIndex: 1, // keep the shadow above the content
      ...cardShadow(c, isDark, true),
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 18,
    },
    clinic: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: 12,
      gap: 8,
    },
    // Light: blends into the white header. Dark: white plate keeps the logo's true colors.
    logoPlate: {
      backgroundColor: '#FFFFFF',
      borderRadius: 12,
      paddingHorizontal: isDark ? 10 : 0,
      paddingVertical: isDark ? 5 : 0,
    },
    logo: { width: 170, height: 40 },
    bellSpace: { width: 44, height: 44 },
  });

export default memo(DashboardHeader);
