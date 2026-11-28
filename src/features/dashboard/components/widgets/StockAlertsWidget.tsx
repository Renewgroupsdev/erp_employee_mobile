import React, { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  BoxIcon,
  CalendarIcon,
  ClockIcon,
  LocationIcon,
  WarningIcon,
} from '../../../../shared/icons/Icons';
import {
  DateBadge,
  getPillColors,
  HeroStatCard,
  LinkPill,
  MetricTile,
  Pill,
  SectionCard,
  SectionLabel,
  SegmentedBar,
  useSessionToggle,
} from '../../../../shared/ui';
import { withSampleData } from '../../../branchManager/model/sampleData';
import {
  buildStockAlerts,
  ExpiringRow,
  LowStockRow,
} from '../../../branchManager/model/stockAlerts';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { showComingSoon } from '../../utils/comingSoon';

/** The "Running low" and "Expiring soon" lists start hidden. Set true to show them at first. */
const STOCK_GROUPS_DEFAULT_OPEN = false;

/** A "Running low" row: name + level, store, status pill, 10-block level bar */
const LowRow = memo(({ row }: { row: LowStockRow }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tone = getPillColors(colors, row.tone);

  return (
    <View
      accessible
      accessibilityLabel={`${row.name}, ${row.location}. ${row.quantity} of ${row.min}. ${row.statusLabel}`}
      style={[styles.itemCard, { backgroundColor: tone.bg }]}
    >
      <View style={styles.itemTop}>
        <View style={[styles.itemIcon, { backgroundColor: tone.fg }]}>
          <BoxIcon color="#FFFFFF" size={16} strokeWidth={2.2} />
        </View>
        <View style={styles.itemText}>
          <Text style={styles.itemName} numberOfLines={1}>
            {row.name}
          </Text>
          {row.location ? (
            <View style={styles.locationRow}>
              <LocationIcon color={colors.textSecondary} size={12} strokeWidth={2} />
              <Text style={styles.itemSub} numberOfLines={1}>
                {row.location}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.qty, { color: tone.fg }]}>
          {row.quantity}
          <Text style={styles.qtyMin}>/{row.min}</Text>
        </Text>
      </View>
      <SegmentedBar filled={row.filled} color={tone.fg} />
      <Pill label={row.statusLabel} tone={row.tone} uppercase />
    </View>
  );
});

/** An "Expiring soon" row: date badge, name, details, expiry pill */
const ExpiringRowView = memo(({ row }: { row: ExpiringRow }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const tone = getPillColors(colors, row.tone);

  return (
    <View
      accessible
      accessibilityLabel={`${row.name}, ${row.details}. ${row.pillLabel}`}
      style={[styles.itemCard, styles.expiringCard, { backgroundColor: tone.bg }]}
    >
      <DateBadge month={row.month} day={row.day} tone={row.tone} />
      <View style={styles.itemText}>
        <Text style={styles.itemName} numberOfLines={1}>
          {row.name}
        </Text>
        <Text style={styles.itemSub} numberOfLines={2}>
          {row.details}
        </Text>
        <View style={styles.pillGap}>
          <Pill label={row.pillLabel} tone={row.tone} />
        </View>
      </View>
    </View>
  );
});

/**
 * STOCK_ALERTS: stock value card, Low stock / Expiring tiles, and the dynamic lists
 * "Running low" and "Expiring soon".
 * All of it is optional: the whole section is hidden when the API sends no `stockAlerts`,
 * and each part (value card, tile, list) shows only when its data is there.
 * (Sample data while USE_SAMPLE_DASHBOARD_DATA is on.) "Stock" has no screen yet: "coming soon".
 */
const StockAlertsWidget = ({ widget }: WidgetProps<'STOCK_ALERTS'>) => {
  const styles = useThemedStyles(makeStyles);
  const { data } = useSourceState<BranchDashboardData>(widget.source);

  const view = useMemo(
    () => (data ? buildStockAlerts(withSampleData(data.stats).stockAlerts) : null),
    [data],
  );
  const openStock = useCallback(() => showComingSoon('Stock'), []);

  // Each list starts collapsed (its count stays visible in the label); the arrow opens it.
  // Remembered while the app runs.
  const [showLow, toggleLow] = useSessionToggle('stock.runningLow', STOCK_GROUPS_DEFAULT_OPEN);
  const [showExpiring, toggleExpiring] = useSessionToggle(
    'stock.expiringSoon',
    STOCK_GROUPS_DEFAULT_OPEN,
  );

  if (!view) {
    return null;
  }
  const { hero, tiles, lowItems, expiringItems } = view;

  return (
    <SectionCard
      Icon={BoxIcon}
      tint="orange"
      title="Stock Alerts"
      subtitle="Low stock and expiring batches"
      right={<LinkPill label="Stock" onPress={openStock} />}
    >
      {hero ? (
        <HeroStatCard
          flat
          tint="green"
          Icon={BoxIcon}
          label="Stock value"
          value={hero.value}
          caption={hero.caption || undefined}
          onPress={openStock}
        />
      ) : null}

      {tiles.length > 0 ? (
        <View style={styles.tiles}>
          {tiles.map(tile => (
            <MetricTile
              key={tile.key}
              Icon={tile.key === 'low' ? WarningIcon : ClockIcon}
              tint="orange"
              label={tile.label}
              value={`${tile.count}`}
              caption={tile.caption}
              onPress={openStock}
            />
          ))}
        </View>
      ) : null}

      {lowItems.length > 0 ? (
        <View style={styles.group}>
          <SectionLabel
            title="Running low"
            count={lowItems.length}
            collapsible={{ open: showLow, onToggle: toggleLow }}
          />
          {showLow ? lowItems.map(row => <LowRow key={row.id} row={row} />) : null}
        </View>
      ) : null}

      {expiringItems.length > 0 ? (
        <View style={styles.group}>
          <SectionLabel
            title="Expiring soon"
            count={expiringItems.length}
            Icon={CalendarIcon}
            collapsible={{ open: showExpiring, onToggle: toggleExpiring }}
          />
          {showExpiring
            ? expiringItems.map(row => <ExpiringRowView key={row.id} row={row} />)
            : null}
        </View>
      ) : null}
    </SectionCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    group: { gap: 10 },
    itemCard: {
      gap: 8,
      padding: 12,
      borderRadius: 14,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    expiringCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    itemTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    itemIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    itemText: { flex: 1, minWidth: 0 },
    itemName: { fontSize: 14, fontWeight: '800', color: c.text },
    itemSub: { fontSize: 11.5, color: c.textSecondary, marginTop: 1, flexShrink: 1 },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
    qty: { fontSize: 19, fontWeight: '800' },
    qtyMin: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    pillGap: { marginTop: 6 },
  });

export default memo(StockAlertsWidget);
