import React, { ComponentType, memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Coordinates, formatCoordinate, PlaceInfo } from '../../../../core/location';
import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import {
  BuildingIcon,
  IconProps,
  LocationIcon,
  MapIcon,
  RefreshIcon,
  TargetIcon,
} from '../../../../shared/icons/Icons';
import { cardShadow } from '../../../branchManager/view/components/styleUtils';

interface Props {
  coords: Coordinates | null;
  place: PlaceInfo | null;
  placeLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

/** "Current location" details: place, area, city, state, lat/lng, accuracy */
const LocationDetailsCard = ({ coords, place, placeLoading, refreshing, onRefresh }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const rows: { Icon: ComponentType<IconProps>; label: string; value?: string }[] = [
    { Icon: BuildingIcon, label: 'Place', value: place?.name },
    { Icon: MapIcon, label: 'Area', value: place?.area },
    { Icon: LocationIcon, label: 'City', value: place?.city },
    {
      Icon: MapIcon,
      label: 'State',
      value: [place?.state, place?.postcode].filter(Boolean).join(' - ') || undefined,
    },
    { Icon: MapIcon, label: 'Country', value: place?.country },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          Current location
        </Text>
        <Pressable
          onPress={onRefresh}
          disabled={refreshing}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Refresh location"
          style={({ pressed }) => [styles.refresh, pressed && styles.pressed]}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.primarySoftText} />
          ) : (
            <RefreshIcon color={colors.primarySoftText} size={16} strokeWidth={2.2} />
          )}
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      {/* Coordinates block */}
      <View style={styles.coordsRow}>
        <CoordBox label="Latitude" value={coords ? formatCoordinate(coords.latitude) : '—'} styles={styles} />
        <CoordBox label="Longitude" value={coords ? formatCoordinate(coords.longitude) : '—'} styles={styles} />
        <CoordBox
          label="Accuracy"
          value={coords ? `±${Math.round(coords.accuracy)} m` : '—'}
          styles={styles}
          Icon={TargetIcon}
          iconColor={colors.primarySoftText}
        />
      </View>

      {/* Address rows */}
      {placeLoading && !place ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.textSecondary} />
          <Text style={styles.muted}>Looking up address…</Text>
        </View>
      ) : (
        rows.map(({ Icon, label, value }) => (
          <View key={label} style={styles.row}>
            <View style={styles.rowIcon}>
              <Icon color={colors.primarySoftText} size={16} />
            </View>
            <Text style={styles.rowLabel}>{label}</Text>
            <Text style={styles.rowValue} numberOfLines={2}>
              {value ?? '—'}
            </Text>
          </View>
        ))
      )}

      {place?.fullAddress ? (
        <Text style={styles.address} numberOfLines={3}>
          {place.fullAddress}
        </Text>
      ) : null}
    </View>
  );
};

const CoordBox = ({
  label,
  value,
  styles,
  Icon,
  iconColor,
}: {
  label: string;
  value: string;
  styles: ReturnType<typeof makeStyles>;
  Icon?: ComponentType<IconProps>;
  iconColor?: string;
}) => (
  <View style={styles.coordBox}>
    <View style={styles.coordLabelRow}>
      {Icon && iconColor ? <Icon color={iconColor} size={12} /> : null}
      <Text style={styles.coordLabel}>{label}</Text>
    </View>
    <Text style={styles.coordValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 22,
      padding: 16,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
      ...cardShadow(c, isDark, false),
    },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 16, fontWeight: '800', color: c.text },
    refresh: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    refreshText: { fontSize: 12, fontWeight: '700', color: c.primarySoftText },
    pressed: { opacity: 0.7 },
    coordsRow: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 6 },
    coordBox: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 14,
      backgroundColor: c.subtleBackground,
    },
    coordLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    coordLabel: { fontSize: 10.5, fontWeight: '600', color: c.textSecondary, textTransform: 'uppercase' },
    coordValue: { fontSize: 13.5, fontWeight: '700', color: c.text, marginTop: 3, fontVariant: ['tabular-nums'] },
    loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
    muted: { fontSize: 13, color: c.textSecondary },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 9,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    rowIcon: {
      width: 28,
      height: 28,
      borderRadius: 9,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowLabel: { width: 70, fontSize: 13, color: c.textSecondary },
    rowValue: { flex: 1, fontSize: 13.5, fontWeight: '600', color: c.text, textAlign: 'right' },
    address: { fontSize: 12, lineHeight: 17, color: c.textSecondary, marginTop: 10 },
  });

export default memo(LocationDetailsCard);
