import React, { memo, ReactNode, useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApi } from '../../../core/hooks/useApi';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { BuildingIcon, CalendarIcon, LocationIcon, MailIcon, PhoneIcon, UserIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import { Franchise, FranchiseStatus } from '../model/franchise';
import { FranchiseService } from '../service/franchiseService';

const STATUS_TINT: Record<FranchiseStatus, Tint> = { Active: 'green', Pending: 'orange', Inactive: 'pink' };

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
      <Text style={styles.rowValue} numberOfLines={2}>{value || '-'}</Text>
    </View>
  );
});

const Body = ({ f }: { f: Franchise }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const st = getTint(colors, STATUS_TINT[f.status]);
  const chips = [
    { icon: BuildingIcon, text: f.code },
    { icon: LocationIcon, text: `${f.city}, ${f.state}` },
    { icon: CalendarIcon, text: `${f.franchiseSharePct}% share` },
  ];
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
      {/* hero */}
      <View style={styles.hero}>
        <View style={styles.heroCircle} />
        <View style={styles.heroTop}>
          <View style={styles.logo}><BuildingIcon color={colors.onPrimary} size={26} /></View>
          <View style={styles.flex}>
            <Text style={styles.heroName} numberOfLines={1}>{f.name}</Text>
            <Text style={styles.heroSub}>Franchise Partner</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: st.bg }]}>
            <Text style={[styles.badgeText, { color: st.fg }]}>{f.status.toUpperCase()}</Text>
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

      <Card title="Basic Information">
        <Row label="Franchise code" value={f.code} />
        <Row label="Franchise name" value={f.name} />
        <Row label="Owner company" value={f.ownerCompany} />
        <Row label="City" value={f.city} />
        <Row label="State" value={f.state} />
        <Row label="Phone" value={f.phone} />
        <Row label="Email" value={f.email} />
        <Row label="GST No" value={f.gst} />
        <Row label="Employees" value={String(f.employees)} />
        <Row label="Agreement period" value={`${f.agreementStart} to ${f.agreementEnd}`} />
      </Card>

      <Card title="Franchise Owner">
        <View style={styles.owner}>
          <View style={styles.ownerAvatar}><Text style={styles.ownerAvatarText}>{f.ownerName[0]?.toUpperCase()}</Text></View>
          <View>
            <Text style={styles.ownerName}>{f.ownerName}</Text>
            <Text style={styles.rowLabel}>Owner</Text>
          </View>
        </View>
        <View style={styles.contact}><PhoneIcon color={colors.primary} size={16} /><Text style={styles.rowValue}>{f.phone}</Text></View>
        <View style={styles.contact}><MailIcon color={colors.primary} size={16} /><Text style={styles.rowValue}>{f.email}</Text></View>
      </Card>

      <Card title="Share Configuration">
        <View style={styles.shareRow}>
          <View style={styles.flex}><Text style={styles.rowLabel}>Franchise share</Text><Text style={styles.shareValue}>{f.franchiseSharePct}%</Text></View>
          <View style={styles.flex}><Text style={styles.rowLabel}>Renew company</Text><Text style={styles.shareValue}>{f.companySharePct}%</Text></View>
        </View>
        <View style={styles.split}>
          <View style={{ flex: f.franchiseSharePct, backgroundColor: colors.primary }} />
          <View style={{ flex: f.companySharePct, backgroundColor: colors.brandGreen }} />
        </View>
        <Row label="Effective from" value={f.effectiveFrom} />
      </Card>
    </ScrollView>
  );
};

/** Franchise details: hero, basic info, owner and share split (read only) */
const FranchiseDetailScreen = ({ route }: ScreenProps<'FranchiseDetail'>) => {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppThemeContext();
  const detail = useApi((signal: AbortSignal, id: string) => FranchiseService.get(id, signal));
  const { execute } = detail;
  const id = route.params.franchiseId;
  useEffect(() => {
    execute(id);
  }, [execute, id]);

  if (detail.data) {
    return <Body f={detail.data} />;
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
        <Text style={styles.rowLabel}>Franchise not found.</Text>
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.background },
    content: { padding: 16, paddingBottom: 32, gap: 12 },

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

    card: { padding: 14, borderRadius: 20, backgroundColor: c.surface, gap: 10 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    bar: { width: 4, height: 16, borderRadius: 2, backgroundColor: c.primary },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.primarySoftText },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowLabel: { fontSize: 12, color: c.textSecondary, fontWeight: '600' },
    rowValue: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '800', color: c.text },

    owner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    ownerAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    ownerAvatarText: { fontSize: 18, fontWeight: '800', color: c.primary },
    ownerName: { fontSize: 15, fontWeight: '800', color: c.text },
    contact: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.subtleBackground },

    shareRow: { flexDirection: 'row' },
    shareValue: { fontSize: 24, fontWeight: '800', color: c.primarySoftText, marginTop: 2 },
    split: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  });

export default memo(FranchiseDetailScreen);
