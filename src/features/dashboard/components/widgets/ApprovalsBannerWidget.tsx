import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../../navigation/navigationRef';
import { Routes } from '../../../../navigation/routes';
import { CheckIcon, ChevronRightIcon } from '../../../../shared/icons/Icons';
import { usePendingApprovalCount } from '../../../branchManager/model/approvalsStore';
import { WidgetProps } from '../../types/DashboardTypes';

/** APPROVALS_BANNER: entry to Approvals (leave, bills, products) with the pending count */
const ApprovalsBannerWidget = (_props: WidgetProps<'APPROVALS_BANNER'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const pendingApprovals = usePendingApprovalCount();
  const openApprovals = useCallback(() => NavigationService.navigate(Routes.Approvals), []);

  return (
    <Pressable
      onPress={openApprovals}
      accessibilityRole="button"
      accessibilityLabel={`Approvals, ${pendingApprovals} pending`}
      style={styles.approvals}
    >
      <View style={styles.approvalsIcon}>
        <CheckIcon color={colors.primarySoftText} size={18} strokeWidth={2.4} />
      </View>
      <View style={styles.approvalsText}>
        <Text style={styles.approvalsTitle}>Approvals</Text>
        <Text style={styles.approvalsSub}>Leave · Bills · Products</Text>
      </View>
      {pendingApprovals > 0 && (
        <View style={styles.approvalsBadge}>
          <Text style={styles.approvalsBadgeText}>{pendingApprovals} pending</Text>
        </View>
      )}
      <ChevronRightIcon color={colors.textSecondary} size={16} strokeWidth={2.2} />
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    approvals: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 16,
      backgroundColor: c.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    approvalsIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    approvalsText: { flex: 1 },
    approvalsTitle: { fontSize: 14.5, fontWeight: '700', color: c.text },
    approvalsSub: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    approvalsBadge: {
      backgroundColor: c.badge,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    approvalsBadgeText: { fontSize: 11.5, fontWeight: '800', color: c.badgeText },
  });

export default memo(ApprovalsBannerWidget);
