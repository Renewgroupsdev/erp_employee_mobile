/** Shared pieces of the appraisal and bonus forms: screen shell, inputs and the summary box */
import React, { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { CloseIcon, GridIcon } from '../../../shared/icons/Icons';
import { ChevronDownIcon } from '../../leads/view/components/leadIcons';

interface ShellProps {
  visible: boolean;
  title: string;
  subtitle: string;
  icon: string;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

export const FormShell = ({ visible, title, subtitle, icon, saving, error, onClose, onSubmit, children }: ShellProps) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.head}>
          <View style={styles.headIcon}><Icon color={colors.onPrimary} size={18} /></View>
          <View style={styles.flex}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
            <CloseIcon color={colors.textSecondary} size={22} />
          </Pressable>
        </View>
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          <View style={styles.footer}>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.buttons}>
              <Pressable onPress={onClose} style={styles.cancel} accessibilityRole="button"><Text style={styles.cancelText}>Cancel</Text></Pressable>
              <Pressable onPress={onSubmit} disabled={saving} style={styles.submit} accessibilityRole="button">
                {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.submitText}>Submit for approval</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export const SelectBox = ({ icon, text, placeholder, locked, onPress }: { icon: string; text: string; placeholder: string; locked?: boolean; onPress: () => void }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <Pressable onPress={onPress} disabled={locked} style={[styles.input, locked && styles.locked]} accessibilityRole="button" accessibilityState={{ disabled: locked }}>
      <Icon color={colors.textSecondary} size={16} />
      <Text style={[styles.inputText, styles.flex, !text && { color: colors.placeholder }]} numberOfLines={1}>{text || placeholder}</Text>
      <ChevronDownIcon color={colors.textSecondary} size={14} />
    </Pressable>
  );
};

export const InputBox = ({ icon, multiline, ...props }: TextInputProps & { icon: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.input, multiline && styles.multi]}>
      <Icon color={colors.textSecondary} size={16} />
      <TextInput {...props} multiline={multiline} placeholderTextColor={colors.placeholder} style={[styles.inputText, styles.flex, styles.textInput, multiline && styles.multiText]} />
    </View>
  );
};

export const Summary = ({ items }: { items: { label: string; value: string }[] }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.summary}>
      {items.map(i => (
        <View key={i.label} style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>{i.label}</Text>
          <Text style={styles.summaryValue}>{i.value}</Text>
        </View>
      ))}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: c.surface },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: c.primarySoft, borderBottomWidth: 1, borderBottomColor: c.border },
    headIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 19, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 11, fontWeight: '600', color: c.textSecondary, marginTop: 2 },
    body: { padding: 16, gap: 14 },
    input: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, backgroundColor: c.surface },
    locked: { backgroundColor: c.subtleBackground },
    inputText: { fontSize: 14, color: c.text },
    textInput: { paddingVertical: 8 },
    multi: { alignItems: 'flex-start', paddingTop: 12 },
    multiText: { minHeight: 64, paddingTop: 0, textAlignVertical: 'top' },
    summary: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, padding: 12, borderRadius: 12, backgroundColor: c.subtleBackground },
    summaryItem: { width: '50%' },
    summaryLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary },
    summaryValue: { fontSize: 14, fontWeight: '800', color: c.text, marginTop: 2 },
    footer: { padding: 14, gap: 8, backgroundColor: c.subtleBackground, borderTopWidth: 1, borderTopColor: c.border },
    error: { fontSize: 12, color: c.error, textAlign: 'center' },
    buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    cancel: { minWidth: 100, height: 42, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    cancelText: { fontSize: 14, fontWeight: '800', color: c.textSecondary },
    submit: { minWidth: 170, height: 42, paddingHorizontal: 18, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    submitText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
  });
