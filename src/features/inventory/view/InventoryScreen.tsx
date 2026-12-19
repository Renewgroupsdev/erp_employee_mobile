import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAccess } from '../../../core/access/accessStore';
import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { PlusIcon } from '../../leads/view/components/leadIcons';
import { serverModules } from '../../modules/model/modules';
import { DEFAULT_ENDPOINT, InventoryKind, InventoryTab, KIND_TEXT, kindOf } from '../model/inventory';
import ProductsList from './ProductsList';
import { PurchaseTab } from '../model/purchase.types';
import PurchaseManagement from './PurchaseManagement';
import VendorsList from './VendorsList';

/**
 * Inventory: tabs come from the menu response (children of the Inventory item), each tab is a sample
 * list screen (Product / Vendor / Purchase) filled from its API endpoint. Restyle freely: the data layer is separate.
 */
const InventoryScreen = ({ route, navigation }: ScreenProps<'Inventory'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const access = useAccess();

  const tabs = useMemo<InventoryTab[]>(() => {
    const parent = serverModules(access)?.find(m => m.route === 'Inventory');
    const out: InventoryTab[] = [];
    (parent?.children ?? []).forEach(c => {
      const kind = kindOf(c.key, c.endpoint, c.label);
      if (kind) {
        out.push({ key: c.key, label: c.label, icon: c.icon, kind, endpoint: c.endpoint || DEFAULT_ENDPOINT[kind] });
      }
    });
    if (out.length) {
      return out;
    }
    // menu has no children for Inventory: show the three standard ones
    return (['products', 'vendors', 'purchases'] as InventoryKind[]).map(kind => ({
      key: kind,
      label: kind === 'products' ? 'Products' : kind === 'vendors' ? 'Vendors' : 'Purchases',
      icon: KIND_TEXT[kind].icon,
      kind,
      endpoint: DEFAULT_ENDPOINT[kind],
    }));
  }, [access]);

  const wanted = route.params?.tab;
  const wantedAt = route.params?.at;
  const scanned = route.params?.scanned;
  const clearScanned = useCallback(() => navigation.setParams({ scanned: undefined }), [navigation]);
  const [activeKey, setActiveKey] = useState(tabs.find(t => t.kind === wanted)?.key ?? tabs[0].key);
  useEffect(() => {
    const hit = tabs.find(t => t.kind === wanted);
    if (hit) {
      setActiveKey(hit.key);
    }
  }, [wanted, wantedAt, tabs]);
  const active = tabs.find(t => t.key === activeKey) ?? tabs[0];
  const [canCreate, setCanCreate] = useState(true);
  const [purchaseAction, setPurchaseAction] = useState<PurchaseTab['action']>(null);

  // Header: the menu item's name as title, and "+ Add Product" at the top right (Products only)
  useLayoutEffect(() => {
    navigation.setOptions({
      title: active.label,
      headerRight:
        active.kind === 'purchases' && purchaseAction
          ? () => (
              <Pressable onPress={() => (navigation.navigate as (r: string) => void)(purchaseAction.route)} accessibilityRole="button" accessibilityLabel={purchaseAction.label} hitSlop={8} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
                <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
                <Text style={styles.addText}>{purchaseAction.shortLabel}</Text>
              </Pressable>
            )
          : (active.kind === 'products' || active.kind === 'vendors') && canCreate
            ? () => (
              <Pressable onPress={() => navigation.navigate(active.kind === 'vendors' ? 'VendorForm' : 'ProductForm')} accessibilityRole="button" accessibilityLabel={active.kind === 'vendors' ? 'Add vendor' : 'Add product'} hitSlop={8} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
                <PlusIcon color={colors.primary} size={15} strokeWidth={2.8} />
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, active.label, active.kind, canCreate, purchaseAction, styles, colors.primary]);

  return (
    <View style={styles.screen}>
      {active.kind === 'products' ? (
        <ProductsList key={active.key} onCreateAllowed={setCanCreate} />
      ) : active.kind === 'vendors' ? (
        <VendorsList key={active.key} onCreateAllowed={setCanCreate} />
      ) : (
        <PurchaseManagement key={active.key} onAction={setPurchaseAction} scanned={scanned} onClearScanned={clearScanned} />
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 10, borderRadius: 16, backgroundColor: c.surface },
    addText: { fontSize: 13, fontWeight: '800', color: c.primary },
    pressed: { opacity: 0.85 },
  });

export default memo(InventoryScreen);
