import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../../navigation/dynamic/iconRegistry';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import { PurchaseRow, PurchaseTone } from '../../model/purchase.types';

const TINT: Record<PurchaseTone, Tint> = { green: 'green', orange: 'orange', red: 'pink', blue: 'blue', purple: 'purple', gray: 'primary' };

/** One purchase record (request, order, receipt, return, stock line, transfer): title, status, small facts grid. */
const PurchaseCard = ({ item, onAction }: { item: PurchaseRow; onAction?: (item: PurchaseRow, key: string) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const status = getTint(colors, TINT[item.status?.tone ?? 'gray']);
  const chip = item.chip ? getTint(colors, TINT[item.chip.tone]) : null;
  const hasView = !!item.actions?.some(a => a.key === 'view');
  return (
    <Pressable disabled={!hasView || !onAction} onPress={() => onAction?.(item, 'view')} accessibilityRole={hasView ? 'button' : undefined} style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.strip, { backgroundColor: status.fg }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.flex}>
            <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
            {item.subtitle ? <Text style={styles.sub} numberOfLines={1}>{item.subtitle}</Text> : null}
          </View>
          <View style={styles.pills}>
            {item.status ? (
              <View style={[styles.pill, { backgroundColor: status.bg }]}>
                <View style={[styles.dot, { backgroundColor: status.fg }]} />
                <Text style={[styles.pillText, { color: status.fg }]}>{item.status.label}</Text>
              </View>
            ) : null}
            {item.chip && chip ? (
              <View style={[styles.pill, { backgroundColor: chip.bg }]}>
                <Text style={[styles.pillText, { color: chip.fg }]}>{item.chip.label}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.facts}>
          {item.facts.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text style={styles.factLabel} numberOfLines={1}>{f.label}</Text>
              <Text style={styles.factValue} numberOfLines={1}>{f.value}</Text>
            </View>
          ))}
        </View>
        {item.actions?.length && onAction ? (
          <View style={styles.actions}>
            {item.actions.map(a => {
              const tint = getTint(colors, TINT[a.tone]);
              const Icon = a.icon ? ICON_REGISTRY[a.icon] : undefined;
              return (
                <Pressable key={a.key} onPress={() => onAction(item, a.key)} accessibilityRole="button" hitSlop={4} style={({ pressed }) => [styles.action, { backgroundColor: tint.bg }, pressed && styles.pressed]}>
                  {Icon ? <Icon color={tint.fg} size={14} /> : null}
                  <Text style={[styles.actionText, { color: tint.fg }]}>{a.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { marginHorizontal: 16, flexDirection: 'row', borderRadius: 20, overflow: 'hidden', backgroundColor: c.surface },
    strip: { width: 5 },
    body: { flex: 1, padding: 14, gap: 12 },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    title: { fontSize: 15.5, fontWeight: '800', color: c.text },
    sub: { fontSize: 11.5, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pills: { alignItems: 'flex-end', gap: 6 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 24, borderRadius: 12 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    action: { minWidth: 76, height: 34, paddingHorizontal: 14, borderRadius: 17, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
    actionText: { fontSize: 12.5, fontWeight: '800' },
    pressed: { opacity: 0.8 },
    facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    fact: { width: '50%', paddingRight: 8 },
    factLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    factValue: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
  });

export default memo(PurchaseCard);
