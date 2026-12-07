import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../../navigation/navigationRef';
import { Routes } from '../../../../navigation/routes';
import { AppAlert } from '../../../../shared/alert';
import { CheckIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import {
  APPROVAL_LABELS,
  ApprovalRequest,
  ApprovalType,
  decideApproval,
  useApprovalsStore,
} from '../../../approvals/model/approvalsStore';
import { MOCK_HR_PENDING } from '../../model/dashboardMock';
import { hasServerPermissions, permissionGranted, useAccess, useCanOr } from '../../../../core/access/accessStore';
import { APPROVAL_RIGHTS, useRoleGroup } from '../../model/roles';
import { WidgetProps } from '../../types/DashboardTypes';

const TYPE_TINT: Record<ApprovalType, Tint> = { leave: 'orange', bill: 'blue', product: 'purple' };

/**
 * APPROVAL_HUB: what THIS role may approve. Count per type (tap = open that tab of Approvals),
 * the first two pending requests with Approve / Reject, and (HR / Admin) the HR queues.
 * Hidden when the role can approve nothing.
 */
const ApprovalHubWidget = (_props: WidgetProps<'APPROVAL_HUB'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const role = useRoleGroup();
  const all = useApprovalsStore();

  // Which request types this user may decide: the server's permissions (approvals.approve, approvals.approve.leave ...),
  // or the built-in role rule when the server sent none
  const access = useAccess();
  const allowed = useMemo<readonly ApprovalType[]>(
    () =>
      hasServerPermissions(access)
        ? (['leave', 'bill', 'product'] as const).filter(
            t => permissionGranted(access!.permissions, 'approvals.approve') || permissionGranted(access!.permissions, `approvals.approve.${t}`),
          )
        : APPROVAL_RIGHTS[role],
    [access, role],
  );
  const hrQueues = useCanOr('hr.leave.approve', role === 'hr' || role === 'admin');
  const pending = useMemo(() => all.filter(a => a.status === 'pending' && allowed.includes(a.type)), [all, allowed]);

  const openAll = useCallback((type?: ApprovalType) => NavigationService.navigate(Routes.Approvals, type ? { type } : undefined), []);
  const confirm = useCallback((item: ApprovalRequest, status: 'approved' | 'rejected') => {
    const verb = status === 'approved' ? 'Approve' : 'Reject';
    AppAlert.show(`${verb} request?`, item.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: verb, style: status === 'rejected' ? 'destructive' : 'default', onPress: () => decideApproval(item.id, status) },
    ]);
  }, []);

  if (allowed.length === 0) {
    return null;
  }

  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.head}>
        <View style={styles.headIcon}><CheckIcon color={colors.onPrimary} size={16} strokeWidth={2.6} /></View>
        <View style={styles.flex}>
          <Text style={styles.title}>Needs your approval</Text>
          <Text style={styles.sub}>{pending.length === 0 ? 'All caught up' : `${pending.length} pending`}</Text>
        </View>
        <Pressable onPress={() => openAll()} accessibilityRole="button"><Text style={styles.link}>View all</Text></Pressable>
      </View>

      <View style={styles.types}>
        {allowed.map(type => {
          const t = getTint(colors, TYPE_TINT[type]);
          const n = pending.filter(a => a.type === type).length;
          return (
            <Pressable key={type} onPress={() => openAll(type)} style={[styles.type, { backgroundColor: t.tile }]} accessibilityRole="button">
              <Text style={[styles.typeValue, { color: t.fg }]}>{n}</Text>
              <Text style={styles.typeLabel}>{APPROVAL_LABELS[type]}</Text>
            </Pressable>
          );
        })}
      </View>

      {pending.slice(0, 2).map(item => (
        <View key={item.id} style={styles.req}>
          <View style={styles.reqTop}>
            <View style={styles.flex}>
              <Text style={styles.reqTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.sub} numberOfLines={1}>{item.requestedBy} · {item.time}</Text>
            </View>
            {item.highlight ? <Text style={styles.highlight}>{item.highlight}</Text> : null}
          </View>
          <View style={styles.actions}>
            <Pressable onPress={() => confirm(item, 'rejected')} style={[styles.act, styles.actGhost]} accessibilityRole="button"><Text style={styles.actGhostText}>Reject</Text></Pressable>
            <Pressable onPress={() => confirm(item, 'approved')} style={[styles.act, styles.actPrimary]} accessibilityRole="button"><Text style={styles.actPrimaryText}>Approve</Text></Pressable>
          </View>
        </View>
      ))}

      {hrQueues ? (
        <Pressable onPress={() => NavigationService.navigate(Routes.HRManagement)} style={styles.hrRow} accessibilityRole="button">
          <Text style={styles.hrLabel}>HR queues</Text>
          <Text style={styles.hrText}>Appraisals {MOCK_HR_PENDING.appraisals} · Bonus {MOCK_HR_PENDING.bonus} · Manpower {MOCK_HR_PENDING.manpower}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { width: '100%', padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 12 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    headIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, fontWeight: '600', marginTop: 1 },
    link: { fontSize: 13, fontWeight: '800', color: c.primary },
    types: { flexDirection: 'row', gap: 8 },
    type: { flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center' },
    typeValue: { fontSize: 22, fontWeight: '800' },
    typeLabel: { fontSize: 11, fontWeight: '700', color: c.textSecondary },
    req: { padding: 12, borderRadius: 14, backgroundColor: c.subtleBackground, gap: 10 },
    reqTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    reqTitle: { fontSize: 13, fontWeight: '800', color: c.text },
    highlight: { fontSize: 13, fontWeight: '800', color: c.primarySoftText },
    actions: { flexDirection: 'row', gap: 8 },
    act: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    actGhost: { backgroundColor: c.errorBackground },
    actGhostText: { fontSize: 12, fontWeight: '800', color: c.error },
    actPrimary: { backgroundColor: c.primary },
    actPrimaryText: { fontSize: 12, fontWeight: '800', color: c.onPrimary },
    hrRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 12, backgroundColor: c.primarySoft },
    hrLabel: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },
    hrText: { fontSize: 12, fontWeight: '700', color: c.primarySoftText },
  });

export default memo(ApprovalHubWidget);
