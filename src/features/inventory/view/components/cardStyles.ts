import { StyleSheet } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';

/** Look shared by the record cards of the Inventory lists (Product, Vendor ...) */
export const makeCardStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { marginHorizontal: 16, flexDirection: 'row', borderRadius: 20, overflow: 'hidden', backgroundColor: c.surface },
    strip: { width: 5 },
    body: { flex: 1, padding: 14, gap: 12 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    thumb: { width: 52, height: 52, borderRadius: 14 },
    thumbFallback: { alignItems: 'center', justifyContent: 'center' },
    thumbText: { fontSize: 20, fontWeight: '800' },
    name: { fontSize: 15.5, fontWeight: '800', color: c.text },
    sub: { fontSize: 11.5, color: c.textSecondary, marginTop: 2, fontWeight: '600' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },
    facts: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    factLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    factValue: { fontSize: 13, fontWeight: '800', color: c.text, marginTop: 2 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    total: { fontSize: 18, fontWeight: '800', color: c.primary, marginTop: 1 },
    action: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    factsCol: { gap: 6, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    lineLabel: { width: 52, fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.3 },
    rowText: { fontSize: 12.5, fontWeight: '600', color: c.text },
  });
