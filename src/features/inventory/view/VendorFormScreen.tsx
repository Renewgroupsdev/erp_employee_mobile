import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import { AppAlert } from '../../../shared/alert';
import { CloseIcon, BuildingIcon } from '../../../shared/icons/Icons';
import { Card, Chips, IconInput, Labeled, SectionTitle } from '../../consultation/view/components/ui';
import { EMPTY_VENDOR_FORM, GST_PATTERN, VendorForm, VendorLookups } from '../model/vendors.types';
import { VendorsService } from '../service/vendorsService';

const NO_LOOKUPS: VendorLookups = { statuses: [] };

/**
 * Add / Edit Vendor. Status list and saved values come from GET inventory/vendors/form;
 * Save sends POST (new) or PUT (edit).
 */
const VendorFormScreen = ({ route, navigation }: ScreenProps<'VendorForm'>) => {
  const vendorId = route.params?.vendorId;
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const [form, setForm] = useState<VendorForm>(EMPTY_VENDOR_FORM);
  const [lookups, setLookups] = useState<VendorLookups>(NO_LOOKUPS);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const set = useCallback(<K extends keyof VendorForm>(key: K, value: VendorForm[K]) => setForm(prev => ({ ...prev, [key]: value })), []);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    VendorsService.form(vendorId, ctrl.signal)
      .then(d => {
        if (ctrl.signal.aborted) {
          return;
        }
        setLookups(d.lookups);
        setForm(d.values ?? EMPTY_VENDOR_FORM);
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
  }, [vendorId, attempt]);

  const errors = useMemo(
    () => ({
      name: form.name.trim() ? '' : 'Enter the vendor name',
      gst: !form.gst.trim() ? 'Enter the GST number' : GST_PATTERN.test(form.gst.trim().toUpperCase()) ? '' : 'Invalid GST number (15 characters)',
      phone: form.phone.length === 10 ? '' : 'Enter a 10-digit mobile number',
      email: !form.email.trim() ? 'Enter the e-mail' : /^\S+@\S+\.\S+$/.test(form.email.trim()) ? '' : 'Enter a valid e-mail',
      address: form.address.trim() ? '' : 'Enter the address',
    }),
    [form],
  );
  const valid = Object.values(errors).every(e => !e);
  const err = (e: string) => (submitted ? e : '');

  const save = useCallback(async () => {
    setSubmitted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      await VendorsService.save(vendorId, form);
      AppAlert.show(vendorId ? 'Vendor updated' : 'Vendor added', `${form.name.trim()} saved.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      AppAlert.show('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  }, [valid, saving, vendorId, form, navigation]);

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

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headIcon}>
          <BuildingIcon color={colors.onPrimary} size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>{vendorId ? 'Edit Vendor' : 'Add Vendor'}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{vendorId ? 'Update the vendor details' : 'Create a vendor'}</Text>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <CloseIcon color={colors.textSecondary} size={22} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} showsVerticalScrollIndicator={false}>
          <SectionTitle icon="building" title="Vendor information" />
          <Card>
            <Labeled label="Vendor name" required error={err(errors.name)}>
              <IconInput icon="building" value={form.name} onChangeText={t => set('name', t)} placeholder="Enter vendor name" maxLength={120} invalid={!!err(errors.name)} />
            </Labeled>
            <Labeled label="GST no" required error={err(errors.gst)}>
              <IconInput icon="receipt" value={form.gst} onChangeText={t => set('gst', t.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15))} placeholder="E.G. 33AABCM1234F1Z5" autoCapitalize="characters" invalid={!!err(errors.gst)} />
            </Labeled>
            <Labeled label="Phone number" required error={err(errors.phone)}>
              <IconInput icon="phone" value={form.phone} onChangeText={t => set('phone', t.replace(/\D/g, '').slice(0, 10))} placeholder="Mobile number" keyboardType="number-pad" invalid={!!err(errors.phone)} />
            </Labeled>
            <Labeled label="Email" required error={err(errors.email)}>
              <IconInput icon="bell" value={form.email} onChangeText={t => set('email', t)} placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" invalid={!!err(errors.email)} />
            </Labeled>
            <Labeled label="Status">
              <Chips options={lookups.statuses} selected={[form.status]} onChange={v => set('status', v[0] as VendorForm['status'])} />
            </Labeled>
            <Labeled label="Address" required error={err(errors.address)}>
              <IconInput icon="map" value={form.address} onChangeText={t => set('address', t)} placeholder="Enter vendor address" multiline maxLength={300} invalid={!!err(errors.address)} />
            </Labeled>
          </Card>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.ghost}>
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.primary, (pressed || saving) && styles.pressed]}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{vendorId ? 'Update vendor' : 'Save vendor'}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    ghost: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    ghostText: { fontSize: 13.5, fontWeight: '800', color: c.textSecondary },
    primary: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    primaryText: { fontSize: 14.5, fontWeight: '800', color: c.onPrimary },
    pressed: { opacity: 0.85 },
  });

export default memo(VendorFormScreen);
