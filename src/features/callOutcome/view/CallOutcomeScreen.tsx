import React, { ComponentRef, memo, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppButton } from '../../../shared/components';
import { PhoneIcon } from '../../../shared/icons/Icons';
import { cardShadow } from '../../../shared/ui/tint';
import { formatFullDate } from '../../followUps/model/followUps.utils';
import { initialsOf } from '../../leads/model/leads.utils';
import { fieldErrors, temperatureOf } from '../model/callOutcome.utils';
import { CallFlow } from '../service/callFlow';
import { useCallRecordings } from '../viewmodel/useCallRecordings';
import { useCallOutcome } from '../viewmodel/useCallOutcome';
import LeadTemperaturePicker from './components/LeadTemperaturePicker';
import NextDate from './components/NextDate';
import RecordingCard from './components/RecordingCard';
import OutcomeGrid from './components/OutcomeGrid';

const blockBack = () => true;

/** Shown after every call from a lead or a follow-up. It has no close button: only a saved answer closes it. */
const CallOutcomeScreen = () => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const vm = useCallOutcome();
  const recordings = useCallRecordings(vm.call, vm.draft, vm.change);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [showNotes, setShowNotes] = useState(false);
  /** Errors show only after Save was pressed, and clear as the fields are filled */
  const [tried, setTried] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', blockBack);
      return () => sub.remove();
    }, []),
  );

  const { change } = vm;
  const selectOutcome = useCallback((outcome: string) => change({ outcome }), [change]);

  if (!vm.call) {
    return <View style={styles.screen} />;
  }
  const { target, calledAt } = vm.call;
  const errors = tried ? fieldErrors(vm.draft, vm.option) : {};
  const save = () => (vm.missing ? setTried(true) : vm.submit());
  const facts = [
    ['Service category', target.serviceCategory],
    ['Service request', target.serviceRequest],
    ['Source', target.source],
    ['Branch', target.branch],
  ] as const;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.head, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.eyebrow}>CALL OUTCOME  •  {formatFullDate(calledAt)}</Text>
        <View style={styles.headRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialsOf(target.name)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{target.name}</Text>
            <Text style={styles.phone}>{target.phone}</Text>
          </View>
          <Pressable onPress={CallFlow.redial} accessibilityRole="button" accessibilityLabel={`Call ${target.name} again`} style={({ pressed }) => [styles.again, pressed && styles.pressed]}>
            <PhoneIcon color={colors.primary} size={15} />
            <Text style={styles.againText}>Call again</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.card, cardShadow(colors, isDark, false)]}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle}>Lead details</Text>
            {target.status ? <Text style={styles.status}>{target.status}</Text> : null}
          </View>
          <View style={styles.facts}>
            {facts.map(([label, value]) => (
              <View key={label} style={styles.fact}>
                <Text style={styles.factLabel}>{label}</Text>
                <Text style={styles.factValue} numberOfLines={2}>{value || '-'}</Text>
              </View>
            ))}
          </View>
          {target.enquiry ? (
            <View style={styles.enquiry}>
              <Text style={styles.factLabel}>Enquiry</Text>
              <Text style={styles.text}>{target.enquiry}</Text>
            </View>
          ) : null}
          {vm.notes ? (
            <Pressable onPress={() => setShowNotes(s => !s)} disabled={!vm.notes.length} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: showNotes }}>
              <Text style={styles.link}>{showNotes ? 'Hide' : 'Previous'} follow-up notes ({vm.notes.length})</Text>
            </Pressable>
          ) : null}
          {showNotes
            ? vm.notes?.map(n => (
                <View key={n.id} style={styles.enquiry}>
                  <Text style={styles.factLabel}>{[n.author, formatFullDate(n.at)].filter(Boolean).join(' • ')}</Text>
                  <Text style={styles.text}>{n.text}</Text>
                </View>
              ))
            : null}
        </View>

        <Text style={styles.question}>What happened on this call?</Text>
        <View style={errors.outcome ? styles.errorBox : undefined}>
          <OutcomeGrid options={vm.options} selected={vm.draft.outcome} onSelect={selectOutcome} />
        </View>
        {errors.outcome ? <Text style={styles.errorText}>{errors.outcome}</Text> : null}

        {vm.option?.needsDate ? (
          // Shown under the answers, often outside the screen: scroll to it
          <View style={styles.next} onLayout={e => scroll.current?.scrollTo({ y: e.nativeEvent.layout.y - 160 })}>
            <Text style={styles.question}>{vm.option.icon === 'appointment' ? 'Appointment date and time' : 'When is the next call?'}</Text>
            <View style={errors.date ? styles.errorBox : undefined}>
              <NextDate date={vm.draft.date} time={vm.draft.time} onChange={change} />
            </View>
            {errors.date ? <Text style={styles.errorText}>{errors.date}</Text> : null}
            <LeadTemperaturePicker value={temperatureOf(vm.draft)} onChange={change} />
          </View>
        ) : null}

        <Text style={styles.question}>Notes <Text style={styles.required}>*</Text></Text>
        <TextInput
          value={vm.draft.notes}
          onChangeText={notes => change({ notes })}
          placeholder="Summary of the conversation"
          accessibilityLabel="Notes, required"
          placeholderTextColor={colors.placeholder}
          multiline
          maxLength={2000}
          style={[styles.input, errors.notes && styles.inputError]}
        />
        {errors.notes ? <Text style={styles.errorText}>{errors.notes}</Text> : null}

        {recordings.allowed !== null ? (
          <>
            <Text style={styles.question}>Call recording</Text>
            <RecordingCard allowed={recordings.allowed} rows={recordings.rows} onAllow={recordings.allow} onToggle={recordings.toggle} />
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={[styles.hint, tried && !!vm.missing && styles.required]}>{vm.missing ?? 'Ready to save.'}</Text>
        {vm.saving ? <ActivityIndicator color={colors.link} style={styles.spinner} /> : <AppButton title="Save & close" onPress={save} />}
      </View>
    </KeyboardAvoidingView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
    head: { gap: 12, paddingHorizontal: 18, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, backgroundColor: c.primary },
    eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: c.onPrimaryMuted },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: c.headerButtonBg, borderWidth: 1, borderColor: c.headerButtonBorder },
    avatarText: { fontSize: 17, fontWeight: '800', color: c.onPrimary },
    name: { fontSize: 19, fontWeight: '800', color: c.onPrimary },
    phone: { marginTop: 2, fontSize: 14, color: c.onPrimaryMuted },
    again: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#FFFFFF' },
    againText: { fontSize: 13, fontWeight: '800', color: c.primary },
    pressed: { opacity: 0.75 },
    content: { gap: 12, padding: 16, paddingBottom: 28 },
    card: { gap: 12, padding: 14, borderRadius: 18, backgroundColor: c.card },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    cardTitle: { fontSize: 15, fontWeight: '800', color: c.text },
    status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', fontSize: 12, fontWeight: '700', color: c.primarySoftText, backgroundColor: c.primarySoft },
    facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    fact: { flexGrow: 1, flexBasis: '46%', gap: 2, padding: 10, borderRadius: 12, backgroundColor: c.subtleBackground },
    factLabel: { fontSize: 12, color: c.textSecondary },
    factValue: { fontSize: 14, fontWeight: '700', color: c.text },
    enquiry: { gap: 3, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: c.primary },
    text: { fontSize: 14, lineHeight: 20, color: c.text },
    link: { fontSize: 13.5, fontWeight: '700', color: c.link },
    question: { marginTop: 6, fontSize: 15, fontWeight: '800', color: c.text },
    required: { color: c.error },
    errorBox: { padding: 8, borderRadius: 18, borderWidth: 1, borderColor: c.error, backgroundColor: c.errorBackground },
    inputError: { borderColor: c.error, backgroundColor: c.errorBackground },
    errorText: { marginTop: -6, fontSize: 12.5, fontWeight: '600', color: c.error },
    next: { gap: 12 },
    input: { minHeight: 100, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground, fontSize: 15, color: c.text, textAlignVertical: 'top' },
    footer: { gap: 8, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, backgroundColor: c.surface },
    hint: { fontSize: 12.5, textAlign: 'center', color: c.textSecondary },
    spinner: { height: 50 },
  });

export default memo(CallOutcomeScreen);
