import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { RecordTone, SectionRecord } from '../model/branchManager.types';
import { buildDetailSections } from '../model/branchManager.utils';
import { useDashboardStore } from '../model/dashboardStore';
import { DashboardService } from '../service/dashboardService';

import { SECTION_ICONS } from './components/sectionIcons';
import { cardShadow, getTint } from './components/styleUtils';

/**
 * Full details of a grid card:
 *   hero summary  ->  numbers breakdown (tiles)  ->  full list of records
 * TODO: load stats + records for `sectionKey` from your API.
 */
const SectionDetailScreen = ({ route, navigation }: ScreenProps<'SectionDetail'>) => {
  const { sectionKey } = route.params;
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { stats } = useDashboardStore();

  const section = useMemo(
    () => (stats ? buildDetailSections(stats).find(s => s.key === sectionKey) : undefined),
    [stats, sectionKey],
  );
  const [records, setRecords] = useState<SectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRecords(await DashboardService.sectionRecords(sectionKey));
    } catch (e) {
      setRecords([]);
      setError(e instanceof Error ? e.message : 'Could not load the details.');
    } finally {
      setLoading(false);
    }
  }, [sectionKey]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    if (section) {
      navigation.setOptions({ title: section.title });
    }
  }, [navigation, section]);

  if (!section) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>Details not available.</Text>
      </View>
    );
  }

  const tint = getTint(colors, section.tint);
  const Icon = SECTION_ICONS[section.icon];
  const toneColors: Record<RecordTone, { bg: string; fg: string }> = {
    green: { bg: colors.successSoft, fg: colors.successText },
    orange: { bg: colors.tintOrangeBg, fg: colors.tintOrange },
    red: { bg: colors.errorBackground, fg: colors.error },
    blue: { bg: colors.primarySoft, fg: colors.primarySoftText },
    gray: { bg: colors.mutedChip, fg: colors.textSecondary },
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={loadRecords} />}
      >
        {/* Summary: same card style as the dashboard insight cards */}
        <View style={[styles.card, styles.summary]}>
          <View style={[styles.summaryBadge, { backgroundColor: tint.bg }]}>
            <Icon color={tint.fg} size={26} strokeWidth={2} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.summaryTitle} numberOfLines={1}>
              {section.title}
            </Text>
            <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              {section.value}
            </Text>
            <Text style={styles.summaryCaption} numberOfLines={1}>
              {section.caption}
            </Text>
          </View>
        </View>

        {/* Breakdown: one clean list instead of a tile grid */}
        <View style={styles.card}>
          {section.rows.map((row, i) => (
            <View
              key={row.label}
              style={[styles.statRow, i < section.rows.length - 1 && styles.itemDivider]}
            >
              <View style={[styles.statDot, { backgroundColor: tint.fg }]} />
              <Text style={styles.statLabel} numberOfLines={1}>
                {row.label}
              </Text>
              <Text style={styles.statValue} numberOfLines={1}>
                {row.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Full list */}
        <View style={styles.listHead}>
          <View style={[styles.mark, { backgroundColor: tint.fg }]} />
          <Text style={styles.listTitle} accessibilityRole="header">
            Full details
          </Text>
          <Text style={styles.count}>{records.length}</Text>
        </View>

        {loading ? (
          <View style={styles.emptyWrap}>
            <ActivityIndicator color={colors.textSecondary} />
          </View>
        ) : records.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>{error ? 'Something went wrong' : 'No data found'}</Text>
            <Text style={styles.empty}>
              {error ?? 'There are no records for this section today.'}
            </Text>
            {error ? (
              <Pressable onPress={loadRecords} accessibilityRole="button" style={styles.retry}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.card}>
            {records.map((item, i) => {
              const tone = item.status ? toneColors[item.status.tone] : null;
              return (
                <View
                  key={item.id}
                  style={[styles.item, i < records.length - 1 && styles.itemDivider]}
                >
                  <View style={styles.flex}>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.itemSub} numberOfLines={2}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <View style={styles.itemRight}>
                    {item.value ? <Text style={styles.itemValue}>{item.value}</Text> : null}
                    {item.status && tone ? (
                      <View style={[styles.status, { backgroundColor: tone.bg }]}>
                        <Text style={[styles.statusText, { color: tone.fg }]}>{item.status.label}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    content: { padding: 16, gap: 16, paddingBottom: 28, flexGrow: 1 },
    emptyWrap: { flex: 1, minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: 6 },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: c.text },
    retry: {
      marginTop: 10,
      paddingHorizontal: 20,
      minHeight: 40,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryText: { fontSize: 14, fontWeight: '700', color: c.primarySoftText },
    missing: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    missingText: { color: c.textSecondary, fontSize: 15 },

    summary: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
    summaryBadge: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    summaryTitle: { fontSize: 12.5, fontWeight: '600', color: c.textSecondary },
    summaryValue: { fontSize: 28, fontWeight: '800', color: c.text, letterSpacing: -0.5 },
    summaryCaption: { fontSize: 12.5, color: c.textSecondary, marginTop: 1 },

    statRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
    statDot: { width: 8, height: 8, borderRadius: 4 },
    statLabel: { flex: 1, fontSize: 14, color: c.textSecondary, fontWeight: '500' },
    statValue: { fontSize: 15, fontWeight: '800', color: c.text },

    listHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    mark: { width: 5, height: 18, borderRadius: 3 },
    listTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: c.text },
    count: {
      fontSize: 12,
      fontWeight: '700',
      color: c.textSecondary,
      backgroundColor: c.mutedChip,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
      overflow: 'hidden',
    },

    card: {
      backgroundColor: c.card,
      borderRadius: 18,
      paddingHorizontal: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      ...cardShadow(c, isDark, false),
    },
    empty: { paddingVertical: 24, textAlign: 'center', color: c.textSecondary, fontSize: 14 },
    item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    itemDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    itemTitle: { fontSize: 14.5, fontWeight: '700', color: c.text },
    itemSub: { fontSize: 12.5, color: c.textSecondary, marginTop: 3 },
    itemRight: { alignItems: 'flex-end', gap: 6 },
    itemValue: { fontSize: 14, fontWeight: '800', color: c.text },
    status: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
    statusText: { fontSize: 11.5, fontWeight: '700' },
  });

export default memo(SectionDetailScreen);
