import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BoxIcon, CloseIcon } from '../../../shared/icons/Icons';
import { PickerSheet } from '../../../shared/ui/PickerSheet';
import { pickFile } from '../../consultation/service/filePicker';
import { Card, Chips, IconInput, Labeled, SectionTitle, SelectBox } from '../../consultation/view/components/ui';
import { calcProductPrice, EMPTY_PRODUCT_FORM, Lookup, ProductForm, ProductLookups, rupees } from '../model/products.types';
import { ProductsService } from '../service/productsService';

const NO_LOOKUPS: ProductLookups = { vendors: [], types: [], statuses: [], defaultGstRate: 18 };
type PickerKey = 'vendor' | 'type';

const labelOf = (list: Lookup[], v: string) => list.find(x => x.value === v)?.label ?? '';
const decimal = (t: string) => t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

/**
 * Add / Edit Product. Dropdowns and saved values come from GET inventory/products/form,
 * Save sends POST (new) or PUT (edit). Selling price, discount, GST and total are calculated live.
 */
const ProductFormScreen = ({ route, navigation }: ScreenProps<'ProductForm'>) => {
  const productId = route.params?.productId;
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [form, setForm] = useState<ProductForm>(EMPTY_PRODUCT_FORM());
  const [lookups, setLookups] = useState<ProductLookups>(NO_LOOKUPS);
  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const set = useCallback(<K extends keyof ProductForm>(key: K, value: ProductForm[K]) => setForm(prev => ({ ...prev, [key]: value })), []);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    ProductsService.form(productId, ctrl.signal)
      .then(d => {
        if (ctrl.signal.aborted) {
          return;
        }
        setLookups(d.lookups);
        setForm(d.values ?? EMPTY_PRODUCT_FORM(d.lookups.defaultGstRate));
      })
      .catch(e => {
        if (!ctrl.signal.aborted) {
          setLoadError(e instanceof Error ? e.message : 'Could not load the form.');
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
        }
      });
    return () => ctrl.abort();
  }, [productId, attempt]);

  const price = useMemo(() => calcProductPrice(form), [form]);

  const errors = useMemo(() => {
    const purchase = parseFloat(form.purchasePrice);
    const disc = parseFloat(form.discount) || 0;
    const gst = parseFloat(form.gstRate);
    return {
      name: form.name.trim() ? '' : 'Enter the product name',
      hsn: !form.hsn || [4, 6, 8].includes(form.hsn.length) ? '' : 'HSN is 4, 6 or 8 digits',
      vendor: form.vendorId ? '' : 'Select a supplier',
      type: form.typeId ? '' : 'Select a type',
      purchase: purchase > 0 ? '' : 'Enter the purchase price',
      margin: (parseFloat(form.margin) || 0) >= 0 ? '' : 'Margin cannot be negative',
      discount: disc >= 0 && disc <= 100 ? '' : 'Discount must be 0 to 100',
      gst: gst >= 0 && gst <= 28 ? '' : 'GST must be 0 to 28',
    };
  }, [form]);
  const valid = Object.values(errors).every(e => !e);
  const err = (e: string) => (submitted ? e : '');

  const choosePhoto = async () => {
    const f = await pickFile('photo');
    if (f) {
      set('imageUri', f.uri);
    }
  };

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await ProductsService.save(productId, form);
      AppAlert.show(productId ? 'Product updated' : 'Product added', `${form.name.trim()} saved.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [valid, saving, productId, form, navigation]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }
  if (loadError) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>{loadError}</Text>
        <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.closeLink}>Close</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const photo = form.imageUri || form.imageUrl;
  const sheet =
    picker === 'vendor'
      ? { title: 'Supplier (Vendor)', options: lookups.vendors, selected: form.vendorId, set: (v: string) => set('vendorId', v) }
      : picker === 'type'
        ? { title: 'Type', options: lookups.types, selected: form.typeId, set: (v: string) => set('typeId', v) }
        : null;

  const pair = (a: React.ReactNode, b: React.ReactNode) => (
    <View style={styles.pair}>
      <View style={styles.flex}>{a}</View>
      <View style={styles.flex}>{b}</View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <BoxIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{productId ? 'Edit Product' : 'Add Product'}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>Create a product and map it to a supplier</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          {/* Live total first: it shows the result of what is typed below */}
          <View style={styles.preview}>
            <Text style={styles.previewTag}>TOTAL AMOUNT</Text>
            <Text style={styles.previewTotal}>{rupees(price.total)}</Text>
            <Text style={styles.previewSub}>Selling {rupees(price.selling)} · GST {rupees(price.gstAmount)}</Text>
          </View>

          <SectionTitle icon="box" title="Product information" />
          <Card>
            <View style={styles.photoRow}>
              <View style={styles.photo}>
                {photo ? <Image source={{ uri: photo }} style={styles.photoImg} /> : <BoxIcon color={colors.primary} size={30} />}
              </View>
              <View style={styles.flex}>
                <Pressable onPress={choosePhoto} accessibilityRole="button" style={styles.outlineBtn}>
                  <Text style={styles.outlineText}>{photo ? 'Change image' : 'Upload image'}</Text>
                </Pressable>
                <Text style={styles.hint}>JPG, PNG or WebP, up to 2 MB.</Text>
              </View>
            </View>
            <Labeled label="Product name" required error={err(errors.name)}>
              <IconInput icon="box" value={form.name} onChangeText={t => set('name', t)} placeholder="Enter product name" maxLength={120} invalid={!!err(errors.name)} />
            </Labeled>
            <Labeled label="HSN code" error={err(errors.hsn)}>
              <IconInput value={form.hsn} onChangeText={t => set('hsn', t.replace(/\D/g, '').slice(0, 8))} placeholder="4, 6 or 8 digits" keyboardType="number-pad" invalid={!!err(errors.hsn)} />
            </Labeled>
            {pair(
              <Labeled label="Supplier (Vendor)" required error={err(errors.vendor)}>
                <SelectBox value={labelOf(lookups.vendors, form.vendorId)} placeholder="Select supplier" icon="users" invalid={!!err(errors.vendor)} onPress={() => setPicker('vendor')} />
              </Labeled>,
              <Labeled label="Type" required error={err(errors.type)}>
                <SelectBox value={labelOf(lookups.types, form.typeId)} placeholder="Select type" icon="grid" invalid={!!err(errors.type)} onPress={() => setPicker('type')} />
              </Labeled>,
            )}
            <Labeled label="Description">
              <IconInput value={form.description} onChangeText={t => set('description', t)} placeholder="Enter product description" multiline maxLength={300} />
            </Labeled>
          </Card>

          <SectionTitle icon="receipt" title="Pricing" />
          <Card>
            {pair(
              <Labeled label="Purchase price (₹)" required error={err(errors.purchase)}>
                <IconInput icon="receipt" value={form.purchasePrice} onChangeText={t => set('purchasePrice', decimal(t))} placeholder="0.00" keyboardType="decimal-pad" invalid={!!err(errors.purchase)} />
              </Labeled>,
              <Labeled label="Product margin (%)" required error={err(errors.margin)}>
                <IconInput icon="chart" value={form.margin} onChangeText={t => set('margin', decimal(t))} placeholder="0" keyboardType="decimal-pad" invalid={!!err(errors.margin)} />
              </Labeled>,
            )}
            {pair(
              <Labeled label="Selling price (₹)">
                <IconInput icon="receipt" value={price.selling.toFixed(2)} locked />
              </Labeled>,
              <Labeled label="Discount (%)" required error={err(errors.discount)}>
                <IconInput icon="target" value={form.discount} onChangeText={t => set('discount', decimal(t))} placeholder="0" keyboardType="decimal-pad" invalid={!!err(errors.discount)} />
              </Labeled>,
            )}
            {pair(
              <Labeled label="Discount amount (₹)">
                <IconInput value={price.discountAmount.toFixed(2)} locked />
              </Labeled>,
              <Labeled label="GST (%)" required error={err(errors.gst)}>
                <IconInput value={form.gstRate} onChangeText={t => set('gstRate', decimal(t))} placeholder="18" keyboardType="decimal-pad" invalid={!!err(errors.gst)} />
              </Labeled>,
            )}
            {pair(
              <Labeled label="GST amount (₹)">
                <IconInput value={price.gstAmount.toFixed(2)} locked />
              </Labeled>,
              <Labeled label="Total amount (₹)">
                <IconInput value={price.total.toFixed(2)} locked />
              </Labeled>,
            )}
            <Labeled label="Status">
              <Chips options={lookups.statuses} selected={[form.status]} onChange={v => set('status', v[0] as ProductForm['status'])} />
            </Labeled>
          </Card>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{productId ? 'Update product' : 'Save product'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <PickerSheet visible={!!sheet} title={sheet?.title ?? ''} options={sheet?.options ?? []} selected={sheet?.selected ?? ''} onSelect={v => sheet?.set(v)} onClose={() => setPicker(null)} />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: c.background },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retry: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    closeLink: { color: c.textSecondary, fontWeight: '700' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.primarySoft },
    headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 17, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    content: { padding: 16, paddingBottom: 28, gap: 12 },
    preview: { padding: 16, borderRadius: 18, backgroundColor: c.primary, gap: 2 },
    previewTag: { fontSize: 11, fontWeight: '800', color: c.onPrimary, opacity: 0.8, letterSpacing: 0.6 },
    previewTotal: { fontSize: 28, fontWeight: '800', color: c.onPrimary },
    previewSub: { fontSize: 12, color: c.onPrimary, opacity: 0.85 },
    pair: { flexDirection: 'row', gap: 10 },
    photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    photo: { width: 76, height: 76, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    photoImg: { width: 76, height: 76 },
    outlineBtn: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    outlineText: { fontSize: 13.5, fontWeight: '800', color: c.primary },
    hint: { fontSize: 12, color: c.textSecondary, marginTop: 4 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(ProductFormScreen);
