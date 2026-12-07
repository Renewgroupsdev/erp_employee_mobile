import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../../navigation/navigationRef';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { GridIcon } from '../../../../shared/icons/Icons';
import { getTint } from '../../../../shared/ui/tint';
import { KPI_BY_ROLE } from '../../model/dashboardMock';
import { useRoleGroup } from '../../model/roles';
import { WidgetProps } from '../../types/DashboardTypes';

/** KPI_STRIP: the numbers THIS role needs, as a sideways row of tiles. A tile with a route opens that screen. */
const KpiStripWidget = ({ widget }: WidgetProps<'KPI_STRIP'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const role = useRoleGroup();
  // Tiles the server sent in the widget settings; built-in sample tiles only when it sent none
  const items = widget.settings.items ?? KPI_BY_ROLE[role];

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{widget.settings.title}</Text>
      {widget.settings.subtitle ? <Text style={styles.sub}>{widget.settings.subtitle}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroller}>
        {items.map(k => {
          const t = getTint(colors, k.tint);
          const Icon = ICON_REGISTRY[k.icon] ?? GridIcon;
          return (
            <Pressable
              key={k.key}
              disabled={!k.route}
              onPress={() => k.route && NavigationService.navigate(k.route)}
              style={[styles.tile, { backgroundColor: t.tile }]}
              accessibilityRole={k.route ? 'button' : undefined}
            >
              <View style={[styles.icon, { backgroundColor: t.fg }]}><Icon color={colors.surface} size={16} /></View>
              <Text style={[styles.value, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit>{k.value}</Text>
              <Text style={styles.label} numberOfLines={1}>{k.label}</Text>
              <Text style={styles.caption} numberOfLines={1}>{k.caption}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { width: '100%', gap: 2 },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    sub: { fontSize: 11, color: c.textSecondary, fontWeight: '600' },
    scroller: { marginHorizontal: -8 },
    row: { paddingHorizontal: 8, paddingTop: 8, gap: 10 },
    tile: { width: 132, padding: 12, borderRadius: 18, gap: 2 },
    icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
    value: { fontSize: 20, fontWeight: '800' },
    label: { fontSize: 12, fontWeight: '700', color: c.text },
    caption: { fontSize: 10.5, color: c.textSecondary },
  });

export default memo(KpiStripWidget);
