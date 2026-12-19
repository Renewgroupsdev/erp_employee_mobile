import React, { memo, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { CheckIcon, CloseIcon, ReceiptIcon } from '../../../shared/icons/Icons';
import { getTint, Tint } from '../../../shared/ui/tint';
import { PurchaseTone } from '../model/purchase.types';
import { PurchaseDetail } from '../model/purchaseFlow.types';
import { PurchaseFlowService } from '../service/purchaseFlowService';

const TINT: Record<PurchaseTone, Tint> = { green: 'green', orange: 'orange', red: 'pink', blue: 'blue', purple: 'purple', gray: 'primary' };

/**
 * View one purchase request / order: summary, purchase journey, details and products.
 * Everything comes from GET inventory/purchase/{tab}/{id}.
 */
const PurchaseDetailScreen = ({ navigation, route }: ScreenProps<'PurchaseDetail'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const { tab, id } = route.params;
  const [data, setData] = useState<PurchaseDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const c = new AbortController();
    setError(null);
    setData(null);
    PurchaseFlowService.detail(tab, id, c.signal)
      .then(d => !c.signal.aborted && setData(d))
      .catch(e => !c.signal.aborted && setError(e instanceof Error ? e.message : 'Could not load this record.'));
    return () => c.abort();
  }, [tab, id, attempt]);

  const close = () => navigation.goBack();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <ReceiptIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{data?.number ?? id}</Text>
          <Text style={styles.subtitle}>{data?.kind ?? 'Loading...'}</Text>
        </View>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      {!data ? (
        <View style={styles.center}>
          {error ? (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retry}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.blob} />
            <View style={styles.heroTop}>
              <Text style={styles.heroKind}>{data.kind.toUpperCase()}</Text>
              <View style={styles.heroPill}>
                <View style={[styles.heroDot, { backgroundColor: getTint(colors, TINT[data.status.tone]).fg }]} />
                <Text style={[styles.heroPillText, { color: getTint(colors, TINT[data.status.tone]).fg }]}>{data.status.label}</Text>
              </View>
            </View>
            <Text style={styles.heroNumber}>{data.number}</Text>
            <Text style={styles.heroSub} numberOfLines={2}>{data.subtitle}</Text>
            <Text style={styles.heroTotalLabel}>{data.totalLabel.toUpperCase()}</Text>
            <Text style={styles.heroTotal}>{data.totalValue}</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Purchase journey</Text>
              <View style={styles.stepTag}>
                <Text style={styles.stepTagText}>Step {Math.max(1, data.journey.findIndex(s => s.state === 'current') + 1)} of {data.journey.length}</Text>
              </View>
            </View>
            <View style={styles.journey}>
              {data.journey.map((s, i) => (
                <View key={s.key} style={styles.stepWrap}>
                  {i > 0 ? <View style={[styles.link, s.state !== 'todo' && styles.linkOn]} /> : null}
                  <View style={[styles.circle, s.state === 'current' && styles.circleCurrent, s.state === 'done' && styles.circleDone, s.state === 'todo' && styles.circleTodo]}>
                    {s.state === 'done' ? <CheckIcon color={colors.primary} size={16} /> : <Text style={[styles.circleNo, s.state === 'current' && { color: colors.onPrimary }]}>{i + 1}</Text>}
                  </View>
                  <Text style={[styles.stepLabel, s.state === 'current' && styles.stepLabelOn]} numberOfLines={2}>{s.label}</Text>
                  {s.ref ? <Text style={[styles.ref, s.state === 'current' && styles.refOn]} numberOfLines={1}>{s.ref}</Text> : <Text style={styles.notYet}>Not yet</Text>}
                  {s.state === 'current' ? <Text style={styles.here}>You are here</Text> : null}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.tiles}>
            {data.info.map(t => (
              <View key={t.label} style={styles.tile}>
                <Text style={styles.tileLabel} numberOfLines={2}>{t.label.toUpperCase()}</Text>
                <Text style={[styles.tileValue, t.tone ? { color: getTint(colors, TINT[t.tone]).fg } : null]} numberOfLines={2}>{t.value}</Text>
              </View>
            ))}
          </View>

          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>{data.itemsLabel}</Text>
            <View style={styles.count}><Text style={styles.countText}>{data.items.length}</Text></View>
          </View>
          {data.items.map((it, i) => (
            <View key={`${it.code}-${i}`} style={styles.item}>
              <View style={styles.itemTop}>
                <View style={styles.flex}>
                  <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
                  <Text style={styles.itemCode}>{it.code}</Text>
                </View>
                <Text style={styles.itemAmount}>{it.amount}</Text>
              </View>
              <View style={styles.itemFacts}>
                {it.facts.map(f => (
                  <View key={f.label} style={styles.itemFact}>
                    <Text style={styles.tileLabel}>{f.label.toUpperCase()}</Text>
                    <Text style={styles.itemFactValue}>{f.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}

          <View style={styles.totals}>
            {data.totals.map(t =>
              t.grand ? (
                <View key={t.label} style={styles.grand}>
                  <Text style={styles.grandLabel}>{t.label}</Text>
                  <Text style={styles.grandValue}>{t.value}</Text>
                </View>
              ) : (
                <View key={t.label} style={styles.totalRow}>
                  <Text style={styles.totalLabel}>{t.label}</Text>
                  <Text style={styles.totalValue}>{t.value}</Text>
                </View>
              ),
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retry: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 17, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    content: { padding: 16, paddingBottom: 32, gap: 12 },
    hero: { padding: 18, borderRadius: 22, backgroundColor: c.primary, overflow: 'hidden', gap: 2 },
    blob: { position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.12)' },
    heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    heroKind: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: c.onPrimary, opacity: 0.8 },
    heroPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF' },
    heroDot: { width: 7, height: 7, borderRadius: 4 },
    heroPillText: { fontSize: 12, fontWeight: '800' },
    heroNumber: { fontSize: 26, fontWeight: '800', color: c.onPrimary, marginTop: 6 },
    heroSub: { fontSize: 12.5, color: c.onPrimary, opacity: 0.9 },
    heroTotalLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6, color: c.onPrimary, opacity: 0.75, marginTop: 14 },
    heroTotal: { fontSize: 28, fontWeight: '800', color: c.onPrimary },
    card: { padding: 14, gap: 14, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cardTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: c.text },
    stepTag: { paddingHorizontal: 10, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    stepTagText: { fontSize: 11, fontWeight: '800', color: c.onPrimary },
    journey: { flexDirection: 'row' },
    stepWrap: { flex: 1, alignItems: 'center', gap: 4 },
    link: { position: 'absolute', left: '-50%', right: '50%', top: 21, borderTopWidth: 2, borderStyle: 'dotted', borderColor: c.border },
    linkOn: { borderColor: c.primary },
    circle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    circleCurrent: { backgroundColor: c.primary, borderWidth: 3, borderColor: c.primarySoft },
    circleDone: { backgroundColor: c.primarySoft, borderWidth: 1.5, borderColor: c.primary },
    circleTodo: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.border },
    circleNo: { fontSize: 15, fontWeight: '800', color: c.textSecondary },
    stepLabel: { fontSize: 10.5, fontWeight: '800', color: c.textSecondary, textAlign: 'center', textTransform: 'uppercase' },
    stepLabelOn: { color: c.primary },
    ref: { fontSize: 10, fontWeight: '700', color: c.textSecondary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: c.primarySoft, overflow: 'hidden' },
    refOn: { backgroundColor: c.text, color: c.surface },
    notYet: { fontSize: 11, fontStyle: 'italic', color: c.textSecondary },
    here: { fontSize: 10, fontWeight: '800', color: '#F59E0B' },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: { width: '48%', flexGrow: 1, padding: 12, gap: 4, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    tileLabel: { fontSize: 10, fontWeight: '800', color: c.textSecondary, letterSpacing: 0.3 },
    tileValue: { fontSize: 14.5, fontWeight: '800', color: c.text },
    count: { minWidth: 24, height: 22, paddingHorizontal: 8, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    countText: { fontSize: 12, fontWeight: '800', color: c.primary },
    item: { padding: 14, gap: 12, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    itemTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    itemName: { fontSize: 15, fontWeight: '800', color: c.text },
    itemCode: { fontSize: 11.5, color: c.textSecondary, marginTop: 2 },
    itemAmount: { fontSize: 16, fontWeight: '800', color: c.text },
    itemFacts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, padding: 10, borderRadius: 12, backgroundColor: c.subtleBackground },
    itemFact: { width: '33.33%', gap: 2, paddingRight: 6 },
    itemFactValue: { fontSize: 13, fontWeight: '800', color: c.text },
    totals: { gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.subtleBackground },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
    totalLabel: { fontSize: 13, color: c.textSecondary },
    totalValue: { fontSize: 13, fontWeight: '700', color: c.text },
    grand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingHorizontal: 14, height: 44, borderRadius: 12, backgroundColor: c.primary },
    grandLabel: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
    grandValue: { fontSize: 17, fontWeight: '800', color: c.onPrimary },
  });

export default memo(PurchaseDetailScreen);
