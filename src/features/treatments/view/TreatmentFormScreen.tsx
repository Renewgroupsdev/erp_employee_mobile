import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { BoxIcon, ReceiptIcon, StethoscopeIcon } from '../../../shared/icons/Icons';
import { Field, PickerOption, PickerSheet } from '../../../shared/ui/PickerSheet';
import { cardShadow, getTint } from '../../../shared/ui/tint';
import { ChevronDownIcon, PlusIcon, SaveIcon, TrashIcon } from '../../leads/view/components/leadIcons';
import {
  calcPrice,
  DiscountType,
  EMPTY_FORM,
  rupees,
  TreatmentForm,
  TreatmentLookups,
  TreatmentStatus,
} from '../model/treatments.types';
import { TreatmentsService } from '../service/treatmentsService';

const NO_LOOKUPS: TreatmentLookups = { categories: [], discountTypes: [], products: [], defaultGstRate: 18 };
const MAX_SITTINGS = 50;

type PickerKey = 'category' | 'discountType' | { product: number };

/** Dropdown look: shows the value, opens a bottom sheet */
const Select = memo(({ value, placeholder, onPress }: { value: string; placeholder: string; onPress: () => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.select}>
      <Text style={[styles.selectText, !value && { color: colors.placeholder }]} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <ChevronDownIcon color={colors.textSecondary} size={16} />
    </Pressable>
  );
});

const SectionHead = memo(({ Icon, title, sub }: { Icon: typeof BoxIcon; title: string; sub: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionIcon}>
        <Icon color={colors.primary} size={20} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSub}>{sub}</Text>
      </View>
    </View>
  );
});

const Row = memo(({ label, value, strong }: { label: string; value: string; strong?: boolean }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sumRow}>
      <Text style={[styles.sumLabel, strong && styles.sumStrong]}>{label}</Text>
      <Text style={[styles.sumValue, strong && styles.sumTotal]}>{value}</Text>
    </View>
  );
});

/**
 * Create / Edit / View a treatment. `treatmentId` = edit, `readOnly` = view only.
 * Dropdowns and saved values come from GET treatments/form; the price preview uses the server's formula.
 */
const TreatmentFormScreen = ({ route, navigation }: ScreenProps<'TreatmentForm'>) => {
  const treatmentId = route.params?.treatmentId;
  const readOnly = route.params?.readOnly === true;
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [form, setForm] = useState<TreatmentForm>(EMPTY_FORM());
  const [lookups, setLookups] = useState<TreatmentLookups>(NO_LOOKUPS);
  const [picker, setPicker] = useState<PickerKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const set = useCallback(<K extends keyof TreatmentForm>(key: K, value: TreatmentForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: readOnly ? 'Treatment Details' : treatmentId ? 'Edit Treatment' : 'Create Treatment' });
  }, [navigation, treatmentId, readOnly]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    TreatmentsService.form(treatmentId, ctrl.signal)
      .then(data => {
        if (ctrl.signal.aborted) {
          return;
        }
        setLookups(data.lookups);
        setForm(data.values ?? EMPTY_FORM(data.lookups.defaultGstRate));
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
  }, [treatmentId, attempt]);

  const price = useMemo(() => calcPrice(form), [form]);
  const category = lookups.categories.find(c => c.value === form.categoryId)?.label ?? '';
  const productOf = useCallback((id: string) => lookups.products.find(p => p.value === id), [lookups.products]);

  const errors = useMemo(() => {
    const sittings = parseInt(form.maxSittings, 10);
    const base = parseFloat(form.basePrice);
    const disc = parseFloat(form.discount) || 0;
    const gst = parseFloat(form.gstRate);
    const ids = form.materials.map(m => m.productId).filter(Boolean);
    return {
      name: form.name.trim() ? '' : 'Enter the treatment name',
      category: form.categoryId ? '' : 'Choose a category',
      sittings: sittings >= 1 && sittings <= MAX_SITTINGS ? '' : `Enter 1 to ${MAX_SITTINGS}`,
      base: base > 0 ? '' : 'Enter the base price',
      discount:
        disc < 0 || (form.discountType === 'percentage' && disc > 100)
          ? 'Percentage must be 0 to 100'
          : form.discountType === 'flat' && disc > (base || 0)
            ? 'Discount cannot be more than the price'
            : '',
      gst: gst >= 0 && gst <= 28 ? '' : 'GST must be 0 to 28',
      materials:
        form.materials.some(m => !m.productId || !(parseFloat(m.qty) > 0))
          ? 'Choose a product and a quantity for every row'
          : new Set(ids).size !== ids.length
            ? 'Each product can be added once'
            : '',
    };
  }, [form]);
  const valid = Object.values(errors).every(e => !e);

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      if (treatmentId) {
        await TreatmentsService.update(treatmentId, form);
      } else {
        await TreatmentsService.create(form);
      }
      AppAlert.show(treatmentId ? 'Treatment updated' : 'Treatment created', `${form.name.trim()} saved.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [valid, saving, treatmentId, form, navigation]);

  const setMaterial = useCallback((i: number, patch: Partial<TreatmentForm['materials'][number]>) => {
    setForm(prev => ({ ...prev, materials: prev.materials.map((m, idx) => (idx === i ? { ...m, ...patch } : m)) }));
  }, []);
  const addMaterial = useCallback(() => {
    setForm(prev => ({ ...prev, materials: [...prev.materials, { productId: '', qty: '1' }] }));
  }, []);
  const removeMaterial = useCallback((i: number) => {
    setForm(prev => ({ ...prev, materials: prev.materials.filter((_, idx) => idx !== i) }));
  }, []);

  const sheet = useMemo(() => {
    if (picker === 'category') {
      return { title: 'Category', options: lookups.categories as PickerOption[], selected: form.categoryId };
    }
    if (picker === 'discountType') {
      return { title: 'Discount type', options: lookups.discountTypes as PickerOption[], selected: form.discountType };
    }
    if (picker && typeof picker === 'object') {
      const taken = new Set(form.materials.map((m, i) => (i === picker.product ? '' : m.productId)));
      return {
        title: 'Product',
        options: lookups.products.filter(p => !taken.has(p.value)).map(p => ({ value: p.value, label: p.label })),
        selected: form.materials[picker.product]?.productId ?? '',
      };
    }
    return null;
  }, [picker, lookups, form.categoryId, form.discountType, form.materials]);

  const onPick = (value: string) => {
    if (picker === 'category') {
      set('categoryId', value);
    } else if (picker === 'discountType') {
      set('discountType', value as DiscountType);
    } else if (picker && typeof picker === 'object') {
      setMaterial(picker.product, { productId: value });
    }
  };

  const input = (extra?: TextInputProps) => ({ placeholderTextColor: colors.placeholder, style: styles.input, ...extra });
  const err = (e: string) => (submitted ? e : '');
  const money = (t: string) => t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{loadError}</Text>
        <Pressable onPress={() => setAttempt(n => n + 1)} accessibilityRole="button" style={styles.retryBtn}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const statuses: { key: TreatmentStatus; label: string }[] = [
    { key: 'active', label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
  ];
  const discountLabel = lookups.discountTypes.find(d => d.value === form.discountType)?.label ?? '';
  const live = getTint(colors, 'primary');

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          {/* Live preview first: it shows the result of what is typed below */}
          <View style={[styles.preview, { backgroundColor: live.tile }, cardShadow(colors, isDark, false)]}>
            <View style={styles.previewTop}>
              <Text style={styles.previewTag}>{readOnly ? 'TREATMENT' : 'LIVE PREVIEW'}</Text>
              <View style={[styles.chip, { backgroundColor: live.bg }]}>
                <Text style={[styles.chipText, { color: live.fg }]}>{category || 'Category'}</Text>
              </View>
            </View>
            <Text style={styles.previewName} numberOfLines={2}>{form.name.trim() || 'Your treatment name'}</Text>
            <Text style={styles.previewDesc} numberOfLines={2}>{form.description.trim() || 'Treatment description will appear here.'}</Text>
            <View style={styles.previewPriceRow}>
              <Text style={styles.previewPrice}>{rupees(price.total)}</Text>
              <Text style={styles.previewPer}>/ treatment · incl. GST</Text>
            </View>
            <View style={styles.previewFacts}>
              <View style={styles.fact}><Text style={styles.factValue}>{parseInt(form.maxSittings, 10) || 1}</Text><Text style={styles.factLabel}>max sittings</Text></View>
              <View style={styles.fact}><Text style={styles.factValue}>{parseFloat(form.gstRate) || 0}%</Text><Text style={styles.factLabel}>GST</Text></View>
              <View style={styles.fact}><Text style={styles.factValue}>{form.materials.filter(m => m.productId).length}</Text><Text style={styles.factLabel}>materials</Text></View>
            </View>
          </View>

          <View pointerEvents={readOnly ? 'none' : 'auto'} style={styles.gap}>
            {/* Basic details */}
            <View style={[styles.card, cardShadow(colors, isDark, false)]}>
              <SectionHead Icon={StethoscopeIcon} title="Basic treatment details" sub="Shown in appointments and packages." />

              <Field label="Treatment name" required error={err(errors.name)}>
                <TextInput {...input({ placeholder: 'e.g. Advanced Hair PRP', autoCapitalize: 'words', maxLength: 120 })} value={form.name} onChangeText={t => set('name', t)} />
              </Field>

              <Field label="Category" required error={err(errors.category)}>
                <Select value={category} placeholder="Select category" onPress={() => setPicker('category')} />
              </Field>

              <Field label="Max sittings" required error={err(errors.sittings)}>
                <TextInput {...input({ placeholder: '1', keyboardType: 'number-pad', maxLength: 2 })} value={form.maxSittings} onChangeText={t => set('maxSittings', t.replace(/\D/g, ''))} />
              </Field>

              <Field label="Status">
                <View style={styles.segment}>
                  {statuses.map(s => {
                    const on = form.status === s.key;
                    return (
                      <Pressable key={s.key} onPress={() => set('status', s.key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.segmentItem, on && styles.segmentItemOn]}>
                        <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{s.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Field>

              <Field label="Description">
                <TextInput
                  {...input({ placeholder: 'Short treatment description', multiline: true, textAlignVertical: 'top', maxLength: 300 })}
                  style={[styles.input, styles.multiline]}
                  value={form.description}
                  onChangeText={t => set('description', t)}
                />
              </Field>
            </View>

            {/* Pricing */}
            <View style={[styles.card, cardShadow(colors, isDark, false)]}>
              <SectionHead Icon={ReceiptIcon} title="Pricing & tax" sub="Discount and GST are calculated automatically." />

              <Field label="Base price (₹)" required error={err(errors.base)}>
                <TextInput {...input({ placeholder: '0', keyboardType: 'decimal-pad' })} value={form.basePrice} onChangeText={t => set('basePrice', money(t))} />
              </Field>

              <Field label="Discount type">
                <Select value={discountLabel} placeholder="Select type" onPress={() => setPicker('discountType')} />
              </Field>

              <Field label={form.discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'} error={err(errors.discount)}>
                <TextInput {...input({ placeholder: '0', keyboardType: 'decimal-pad' })} value={form.discount} onChangeText={t => set('discount', money(t))} />
              </Field>

              <Field label="GST rate (%)" required error={err(errors.gst)}>
                <TextInput {...input({ placeholder: '18', keyboardType: 'decimal-pad' })} value={form.gstRate} onChangeText={t => set('gstRate', money(t))} />
              </Field>

              <View style={styles.summary}>
                <Row label="After discount" value={rupees(price.afterDiscount)} />
                <Row label="GST" value={rupees(price.gstAmount)} />
                <Row label="Total treatment price" value={rupees(price.total)} strong />
              </View>
            </View>

            {/* Consumables */}
            <View style={[styles.card, cardShadow(colors, isDark, false)]}>
              <SectionHead Icon={BoxIcon} title="Consumables / materials" sub="What is used for one sitting of this treatment." />

              {form.materials.length === 0 ? <Text style={styles.noMaterials}>No materials added.</Text> : null}
              {form.materials.map((m, i) => {
                const product = productOf(m.productId);
                return (
                  <View key={i} style={styles.material}>
                    <View style={styles.flex}>
                      <Select value={product?.label ?? ''} placeholder="Select product" onPress={() => setPicker({ product: i })} />
                    </View>
                    <View style={styles.qtyBox}>
                      <TextInput
                        {...input({ placeholder: '1', keyboardType: 'decimal-pad' })}
                        style={[styles.input, styles.qty]}
                        value={m.qty}
                        onChangeText={t => setMaterial(i, { qty: money(t) })}
                      />
                      <Text style={styles.unit} numberOfLines={1}>{product?.unit ?? 'unit'}</Text>
                    </View>
                    <Pressable onPress={() => removeMaterial(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Remove material" style={styles.remove}>
                      <TrashIcon color={colors.error} size={18} />
                    </Pressable>
                  </View>
                );
              })}
              {err(errors.materials) ? <Text style={styles.fieldError}>{err(errors.materials)}</Text> : null}

              <Pressable onPress={addMaterial} accessibilityRole="button" style={({ pressed }) => [styles.addMaterial, pressed && styles.pressed]}>
                <PlusIcon color={colors.primary} size={16} strokeWidth={2.6} />
                <Text style={styles.addMaterialText}>Add material</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>

        {readOnly ? null : (
          <View style={styles.footer}>
            <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.saveBtn, (pressed || saving) && styles.pressed]}>
              {saving ? (
                <ActivityIndicator color={colors.buttonText} />
              ) : (
                <>
                  <SaveIcon color={colors.buttonText} size={18} />
                  <Text style={styles.saveText}>{treatmentId ? 'Update Treatment' : 'Create Treatment'}</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      {sheet && picker ? <PickerSheet visible title={sheet.title} options={sheet.options} selected={sheet.selected} onSelect={onPick} onClose={() => setPicker(null)} /> : null}
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    errorText: { color: c.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    retryBtn: { marginTop: 12, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, backgroundColor: c.primary },
    retryText: { color: c.buttonText, fontWeight: '800' },
    content: { padding: 16, paddingBottom: 24, gap: 14 },
    gap: { gap: 14 },
    card: {
      borderRadius: 20,
      padding: 16,
      gap: 14,
      backgroundColor: c.card,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: c.border,
    },
    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    sectionIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    sectionTitle: { fontSize: 15, fontWeight: '800', color: c.text },
    sectionSub: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
    input: { minHeight: 46, paddingHorizontal: 12, borderRadius: 12, fontSize: 14.5, color: c.text, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    multiline: { minHeight: 84, paddingTop: 12 },
    select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 46, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.inputBackground, borderWidth: 1, borderColor: c.inputBorder },
    selectText: { flex: 1, fontSize: 14.5, color: c.text },
    segment: { flexDirection: 'row', gap: 8, padding: 4, borderRadius: 14, backgroundColor: c.mutedChip },
    segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 11 },
    segmentItemOn: { backgroundColor: c.primary },
    segmentText: { fontSize: 13.5, fontWeight: '700', color: c.textSecondary },
    segmentTextOn: { color: c.buttonText },
    summary: { borderRadius: 14, overflow: 'hidden', backgroundColor: c.subtleBackground, padding: 12, gap: 10 },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sumLabel: { fontSize: 13, color: c.textSecondary },
    sumValue: { fontSize: 13.5, fontWeight: '700', color: c.text },
    sumStrong: { fontWeight: '800', color: c.primarySoftText },
    sumTotal: { fontSize: 18, fontWeight: '800', color: c.primarySoftText },
    noMaterials: { fontSize: 13, color: c.textSecondary },
    material: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    qtyBox: { width: 92 },
    qty: { textAlign: 'center' },
    unit: { fontSize: 10.5, color: c.textSecondary, textAlign: 'center', marginTop: 2 },
    remove: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    fieldError: { fontSize: 12, color: c.error },
    addMaterial: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: c.primary },
    addMaterialText: { fontSize: 14, fontWeight: '800', color: c.primary },
    preview: { borderRadius: 20, padding: 16, gap: 8 },
    previewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    previewTag: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6, color: c.textSecondary },
    chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    chipText: { fontSize: 12, fontWeight: '800' },
    previewName: { fontSize: 19, fontWeight: '800', color: c.text },
    previewDesc: { fontSize: 12.5, color: c.textSecondary },
    previewPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
    previewPrice: { fontSize: 30, fontWeight: '800', color: c.primarySoftText },
    previewPer: { fontSize: 12, color: c.textSecondary },
    previewFacts: { flexDirection: 'row', gap: 8, marginTop: 4 },
    fact: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: c.surface },
    factValue: { fontSize: 15, fontWeight: '800', color: c.text },
    factLabel: { fontSize: 10.5, color: c.textSecondary, marginTop: 1 },
    footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, backgroundColor: c.surface },
    saveBtn: { height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.primary },
    saveText: { fontSize: 15, fontWeight: '800', color: c.buttonText },
    pressed: { opacity: 0.8 },
  });

export default memo(TreatmentFormScreen);
