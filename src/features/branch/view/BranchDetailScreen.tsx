import React, { memo, ReactNode, useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApi } from '../../../core/hooks/useApi';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { BuildingIcon, CalendarIcon, LocationIcon, MailIcon, PhoneIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { Branch, BranchStatus } from '../model/branch';
import { BranchService } from '../service/branchService';

const STATUS_TINT: Record<BranchStatus, Tint> = { Active: 'green', Inactive: 'pink' };

const Card = memo(({ title, children }: { title: string; children: ReactNode }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={styles.cardHead}>
        <View style={styles.bar} />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
});

const Row = memo(({ label, value }: { label: string; value: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value || '-'}</Text>
    </View>
  );
});

const Body = ({ b }: { b: Branch }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const st = getTint(colors, STATUS_TINT[b.status]);
  const chips = [
    { icon: BuildingIcon, text: b.code },
    { icon: LocationIcon, text: `${b.city}, ${b.state}` },
  ];
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.heroCircle} />
        <View style={styles.heroTop}>
          <View style={styles.logo}><BuildingIcon color={colors.onPrimary} size={26} /></View>
          <View style={styles.flex}>
            <Text style={styles.heroName} numberOfLines={1}>{b.name}</Text>
            <Text style={styles.heroSub}>Company Owned Branch</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: st.bg }]}>
            <Text style={[styles.badgeText, { color: st.fg }]}>{b.status.toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.chips}>
          {chips.map(c => (
            <View key={c.text} style={styles.chip}>
              <c.icon color={colors.onPrimary} size={13} />
              <Text style={styles.chipText}>{c.text}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.stats}>
        {[['Employees', String(b.employees)], ['Customers', String(b.customers)]].map(([l, v]) => (
          <View key={l} style={styles.stat}>
            <Text style={styles.statValue}>{v}</Text>
            <Text style={styles.statLabel}>{l}</Text>
          </View>
        ))}
      </View>

      <Card title="Basic Information">
        <Row label="Branch code" value={b.code} />
        <Row label="Branch name" value={b.name} />
        <Row label="City" value={b.city} />
        <Row label="State" value={b.state} />
        <Row label="Phone" value={b.phone} />
        <Row label="Email" value={b.email} />
        <View style={styles.addr}>
          <Text style={styles.rowLabel}>Address</Text>
          <Text style={styles.addrText}>{b.address}</Text>
        </View>
      </Card>

      <Card title="Branch Head">
        <View style={styles.owner}>
          <View style={styles.ownerAvatar}><Text style={styles.ownerAvatarText}>{b.head.slice(0, 2).toUpperCase()}</Text></View>
          <View>
            <Text style={styles.ownerName}>{b.head}</Text>
            <Text style={styles.rowLabel}>Branch Head</Text>
          </View>
        </View>
        <View style={styles.contact}><PhoneIcon color={colors.primary} size={16} /><Text style={styles.rowValueLeft}>{b.phone}</Text></View>
        <View style={styles.contact}><MailIcon color={colors.primary} size={16} /><Text style={styles.rowValueLeft}>{b.email}</Text></View>
        <View style={styles.contact}><CalendarIcon color={colors.primary} size={16} /><Text style={styles.rowValueLeft}>Opened {b.opened}</Text></View>
      </Card>
    </ScrollView>
  );
};

/** Branch details: hero, counts, basic info and branch head (read only) */
const BranchDetailScreen = ({ route }: ScreenProps<'BranchDetail'>) => {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppThemeContext();
  const detail = useApi((signal: AbortSignal, id: string) => BranchService.get(id, signal));
  const { execute } = detail;
  const id = route.params.branchId;
  useEffect(() => {
    execute(id);
  }, [execute, id]);

  if (detail.data) {
    return <Body b={detail.data} />;
  }
  return (
    <View style={styles.center}>
      {detail.loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : detail.error ? (
        <Pressable onPress={() => execute(id)} accessibilityRole="button">
          <Text style={styles.rowLabel}>{detail.error.message} Tap to retry.</Text>
        </Pressable>
      ) : (
        <Text style={styles.rowLabel}>Branch not found.</Text>
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    content: { padding: 16, gap: 12 },

    hero: { padding: 16, borderRadius: 22, backgroundColor: c.primary, overflow: 'hidden', gap: 14 },
    heroCircle: { position: 'absolute', top: -60, right: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.10)' },
    heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    logo: { width: 54, height: 54, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
    heroName: { fontSize: 22, fontWeight: '800', color: c.onPrimary },
    heroSub: { fontSize: 12, color: c.onPrimaryMuted, marginTop: 2 },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 26, borderRadius: 13, backgroundColor: c.headerCardBg, borderWidth: 1, borderColor: c.headerCardBorder },
    chipText: { fontSize: 11, fontWeight: '700', color: c.onPrimary },

    stats: { flexDirection: 'row', gap: 10 },
    stat: { flex: 1, padding: 12, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center' },
    statValue: { fontSize: 22, fontWeight: '800', color: c.primarySoftText },
    statLabel: { fontSize: 11, fontWeight: '700', color: c.primarySoftText },

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 10 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    bar: { width: 4, height: 16, borderRadius: 2, backgroundColor: c.primary },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.primarySoftText },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowLabel: { fontSize: 12, color: c.textSecondary, fontWeight: '600' },
    rowValue: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '800', color: c.text },
    rowValueLeft: { fontSize: 13, fontWeight: '700', color: c.text },
    addr: { gap: 4 },
    addrText: { fontSize: 13, fontWeight: '700', color: c.primarySoftText, lineHeight: 19 },

    owner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    ownerAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    ownerAvatarText: { fontSize: 16, fontWeight: '800', color: c.primary },
    ownerName: { fontSize: 15, fontWeight: '800', color: c.text },
    contact: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.subtleBackground },
  });

export default memo(BranchDetailScreen);
