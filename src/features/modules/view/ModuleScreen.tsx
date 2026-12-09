import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Api, TokenStorage } from '../../../core/api';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { Routes } from '../../../navigation/routes';
import { ScreenProps } from '../../../navigation/types';
import { GridIcon } from '../../../shared/icons/Icons';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { getModule, ModuleItem, ModuleStat } from '../model/modules';

type ModuleResponse = {
  data?: { stats?: ModuleStat[]; items?: ModuleItem[] | null };
};


/**
 * THE reusable screen behind every drawer menu item.
 * It draws title, stat tiles and a list from the module's config
 * (features/modules/model/modules.ts) and loads them from `config.endpoint`.
 */
const ModuleScreen = ({ route, navigation }: ScreenProps<typeof Routes.Module>) => {
  const config = getModule(route.params.moduleKey);
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState<ModuleStat[]>([]);
  const [items, setItems] = useState<ModuleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: config?.label ?? '' });
  }, [navigation, config?.label]);

  const endpoint = config?.endpoint;
  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!endpoint) {
        return;
      }
      setLoading(true);
      setError(null);
      try {
        // employee/<role_id>/<endpoint>
        const roleId = String(TokenStorage.getRoleId() ?? '');
        const path = endpoint.includes('{role_id}')
          ? endpoint.replace('{role_id}', roleId)
          : `${roleId}/${endpoint.replace(/^\/+/, '')}`;
        const res = await Api.get<ModuleResponse>(path, { signal });
        setStats(res.data?.stats ?? []);
        setItems(res.data?.items ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load.');
      } finally {
        setLoading(false);
      }
    },
    [endpoint],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const tint = useMemo(() => getTint(colors, config?.tint ?? 'primary'), [colors, config?.tint]);

  if (!config) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>This screen is not available.</Text>
      </View>
    );
  }

  const toneColors: Record<NonNullable<ModuleItem['status']>['tone'], { bg: string; fg: string }> = {
    green: { bg: colors.successSoft, fg: colors.successText },
    orange: { bg: colors.tintOrangeBg, fg: colors.tintOrange },
    red: { bg: colors.errorBackground, fg: colors.error },
    blue: { bg: colors.primarySoft, fg: colors.primarySoftText },
    gray: { bg: colors.mutedChip, fg: colors.textSecondary },
  };
  const Icon = ICON_REGISTRY[config.icon] ?? GridIcon;
  const tiles = stats.map((s, i) => ({ key: `${i}-${s.label}`, label: s.label, value: s.value, caption: s.caption }));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load()} />}
    >
      {/* Title card */}
      <View style={[styles.hero, cardShadow(colors, isDark, false)]}>
        <View style={[styles.heroIcon, { backgroundColor: tint.bg }]}>
          <Icon color={tint.fg} size={26} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroTitle}>{config.label}</Text>
          <Text style={styles.heroText}>{config.description}</Text>
        </View>
      </View>

      {/* Stat tiles */}
      <View style={styles.tiles}>
        {tiles.map(t => (
          <View key={t.key} style={[styles.tile, { backgroundColor: tint.tile }]}>
            <Text style={[styles.tileValue, { color: tint.fg }]}>{String(t.value)}</Text>
            <Text style={styles.tileLabel} numberOfLines={1}>
              {t.label}
            </Text>
            {t.caption ? <Text style={styles.tileCaption}>{t.caption}</Text> : null}
          </View>
        ))}
      </View>

      {/* List */}
      <Text style={styles.listTitle}>{config.listTitle}</Text>
      {error ? (
        <View style={styles.empty}>
          <Text style={[styles.muted, { color: colors.error }]}>{error}</Text>
          <Text style={[styles.muted, { color: tint.fg, marginTop: 10, fontWeight: '700' }]} onPress={() => load()}>
            Retry
          </Text>
        </View>
      ) : loading && items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.muted}>Loading...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.muted}>
            {endpoint ? 'Nothing to show.' : 'No data source for this item.'}
          </Text>
        </View>
      ) : (
        <View style={[styles.card, cardShadow(colors, isDark, false)]}>
          {items.map((item, i) => {
            const tone = item.status ? toneColors[item.status.tone] : null;
            return (
              <View key={String(item.id)} style={[styles.row, i > 0 && styles.rowBorder]}>
                <View style={styles.flex}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.rowRight}>
                  {item.value ? <Text style={styles.rowValue}>{item.value}</Text> : null}
                  {item.status && tone ? (
                    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                      <Text style={[styles.badgeText, { color: tone.fg }]}>{item.status.label}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    content: { padding: 16, paddingBottom: 32, gap: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    muted: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    hero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: 18,
      backgroundColor: c.surface,
    },
    heroIcon: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTitle: { fontSize: 17, fontWeight: '700', color: c.text },
    heroText: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    tiles: { flexDirection: 'row', gap: 10 },
    tile: { flex: 1, padding: 12, borderRadius: 16 },
    tileValue: { fontSize: 22, fontWeight: '800' },
    tileLabel: { fontSize: 12, fontWeight: '600', color: c.textSecondary, marginTop: 4 },
    tileCaption: { fontSize: 11, color: c.textSecondary, marginTop: 2 },
    listTitle: { fontSize: 15, fontWeight: '700', color: c.text },
    empty: {
      padding: 28,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    card: { borderRadius: 16, backgroundColor: c.surface, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    rowTitle: { fontSize: 14, fontWeight: '600', color: c.text },
    rowSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    rowRight: { alignItems: 'flex-end', gap: 4 },
    rowValue: { fontSize: 14, fontWeight: '700', color: c.text },
    badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    badgeText: { fontSize: 11, fontWeight: '600', color: c.text },
  });

export default memo(ModuleScreen);
