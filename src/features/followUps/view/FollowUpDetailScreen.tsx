import React, { memo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ScreenProps } from '../../../navigation/types';
import {
  BoltIcon,
  BuildingIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  GridIcon,
  LocationIcon,
  PhoneIcon,
  RefreshIcon,
  StethoscopeIcon,
  TargetIcon,
  UsersIcon,
} from '../../../shared/icons/Icons';
import { IconProps } from '../../../shared/icons/Icons';
import { cardShadow } from '../../../shared/ui/tint';
import { followUpTarget } from '../../callOutcome/model/callOutcome.utils';
import { CallFlow } from '../../callOutcome/service/callFlow';
import { initialsOf } from '../../leads/model/leads.utils';
import { ClipboardIcon, FemaleIcon, MaleIcon, OtherGenderIcon } from '../../leads/view/components/leadIcons';
import { FOLLOW_UP_TYPE_LABELS } from '../model/followUps.types';
import { formatFullDate } from '../model/followUps.utils';
import { useFollowUpDetail } from '../viewmodel/useFollowUpDetail';

const GENDER_ICONS = { male: MaleIcon, female: FemaleIcon, other: OtherGenderIcon } as const;
const DASH = '-';

/**
 * Follow-up details (opened by "View"): blue header with the lead's name, id, status and phone,
 * three summary cards, contact and source, service interest, and the recent call notes.
 * Data comes from FollowUpsService.get(); notes are added with FollowUpsService.addNote().
 */
const FollowUpDetailScreen = ({ route, navigation }: ScreenProps<'FollowUpDetail'>) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { detail, loading, error, retry, addNote, saving, saveError } = useFollowUpDetail(route.params.followUpId);
  const [noteText, setNoteText] = useState('');

  const close = () => navigation.goBack();
  const saveNote = async () => {
    const text = noteText.trim();
    if (text && (await addNote(text))) {
      setNoteText('');
    }
  };

  if (!detail) {
    return (
      <SafeAreaView style={styles.center}>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <Text style={styles.errorText}>{error ?? 'Follow-up not found.'}</Text>
            {error ? (
              <Pressable onPress={retry} accessibilityRole="button" style={styles.errorBtn}>
                <Text style={styles.errorBtnText}>Retry</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={close} accessibilityRole="button" style={styles.errorBtn}>
              <Text style={styles.errorBtnText}>Close</Text>
            </Pressable>
          </>
        )}
      </SafeAreaView>
    );
  }

  const GenderIcon = detail.gender ? GENDER_ICONS[detail.gender] : GENDER_ICONS.other;
  const gender = detail.gender ? detail.gender[0].toUpperCase() + detail.gender.slice(1) : DASH;

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        {/* Header */}
        <View style={[styles.head, { paddingTop: insets.top + 18 }]}>
          <View style={styles.headCircle} />
          <Pressable
            onPress={close}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[styles.closeBtn, { top: insets.top + 12 }]}
          >
            <CloseIcon color={colors.onPrimary} size={18} />
          </Pressable>

          <View style={styles.headRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialsOf(detail.name)}</Text>
            </View>
            <View style={styles.headMain}>
              <Text style={styles.name} numberOfLines={2}>
                {detail.name}
              </Text>
              <View style={styles.chips}>
                <View style={styles.chip}>
                  <Text style={styles.chipText}># {detail.leadId}</Text>
                </View>
                <View style={[styles.chip, styles.chipSolid]}>
                  <Text style={[styles.chipText, { color: colors.primary }]}>{detail.leadStatus}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.phoneChip}>
            <PhoneIcon color={colors.onPrimary} size={15} />
            <Text style={styles.phoneText}>{detail.phone}</Text>
            <Pressable
              onPress={() => CallFlow.start(followUpTarget(detail))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Call ${detail.name}`}
              style={styles.callPill}
            >
              <Text style={styles.callText}>Call</Text>
            </Pressable>
          </View>
        </View>

        {/* Summary cards */}
        <View style={styles.summary}>
          <Summary Icon={RefreshIcon} value={`${detail.count}`} label="Follow-ups" />
          <Summary
            Icon={CalendarIcon}
            value={detail.date ? formatFullDate(detail.date) : DASH}
            label="Next call-back"
            small
          />
          <Summary Icon={BoltIcon} value={FOLLOW_UP_TYPE_LABELS[detail.type]} label="Type" />
        </View>

        {/* Contact & source */}
        <Section Icon={UsersIcon} title="CONTACT & SOURCE" />
        <View style={styles.grid}>
          <Info Icon={GenderIcon} label="Gender" value={gender} />
          <Info Icon={TargetIcon} label="Source" value={detail.source || DASH} />
          <Info Icon={LocationIcon} label="Branch" value={detail.branch || DASH} />
          <Info Icon={PhoneIcon} label="Telecaller" value={detail.telecaller || DASH} />
        </View>

        {/* Service interest */}
        <Section Icon={StethoscopeIcon} title="SERVICE INTEREST" />
        <View style={styles.grid}>
          <Info Icon={GridIcon} label="Service category" value={detail.serviceCategory || DASH} />
          <Info Icon={ClipboardIcon} label="Service request" value={detail.serviceRequest || DASH} />
        </View>

        {/* Call notes */}
        <Section Icon={BuildingIcon} title="RECENT CALL NOTES" badge={detail.notes.length} />
        <View style={styles.notes}>
          <TextInput
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Write a call note"
            placeholderTextColor={colors.placeholder}
            multiline
            style={styles.noteInput}
          />
          {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
          <Pressable
            onPress={saveNote}
            disabled={saving || !noteText.trim()}
            accessibilityRole="button"
            style={[styles.errorBtn, styles.saveBtn, (saving || !noteText.trim()) && { opacity: 0.5 }]}
          >
            <Text style={styles.errorBtnText}>{saving ? 'Saving...' : 'Add note'}</Text>
          </Pressable>
          {detail.notes.length === 0 ? (
            <Text style={styles.empty}>No call notes yet.</Text>
          ) : (
            detail.notes.map(note => (
              <View key={note.id} style={styles.noteRow}>
                <View style={styles.noteAvatar}>
                  <Text style={styles.noteAvatarText}>{initialsOf(note.author).slice(0, 1)}</Text>
                </View>
                <View style={[styles.noteCard, cardShadow(colors, isDark, false)]}>
                  <View style={styles.noteTop}>
                    <Text style={styles.noteAuthor} numberOfLines={1}>
                      {note.author}
                    </Text>
                    <View style={styles.noteDate}>
                      <ClockIcon color={colors.textSecondary} size={12} />
                      <Text style={styles.noteDateText}>{formatFullDate(note.at)}</Text>
                    </View>
                  </View>
                  <Text style={styles.noteText}>{note.text}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

/* ---------------- small pieces ---------------- */

const Summary = memo(
  ({
    Icon,
    value,
    label,
    small,
  }: {
    Icon: React.ComponentType<IconProps>;
    value: string;
    label: string;
    small?: boolean;
  }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.sumCard}>
        <Icon color={colors.primary} size={17} />
        <Text style={[styles.sumValue, small && styles.sumValueSmall]} numberOfLines={3}>
          {value}
        </Text>
        <Text style={styles.sumLabel}>{label}</Text>
      </View>
    );
  },
);

const Section = memo(
  ({ Icon, title, badge }: { Icon: React.ComponentType<IconProps>; title: string; badge?: number }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.section}>
        <Icon color={colors.primary} size={16} />
        <Text style={styles.sectionText}>{title}</Text>
        {badge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
    );
  },
);

const Info = memo(
  ({ Icon, label, value }: { Icon: React.ComponentType<IconProps>; label: string; value: string }) => {
    const { colors } = useAppThemeContext();
    const styles = useThemedStyles(makeStyles);
    return (
      <View style={styles.info}>
        <View style={styles.infoIcon}>
          <Icon color={colors.primary} size={17} />
        </View>
        <View style={styles.infoText}>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue} numberOfLines={2}>
            {value}
          </Text>
        </View>
      </View>
    );
  },
);

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: c.background },
    errorText: { fontSize: 14, color: c.textSecondary },
    errorBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: c.primarySoft },
    errorBtnText: { fontSize: 14, fontWeight: '700', color: c.primarySoftText },

    head: { backgroundColor: c.primary, paddingHorizontal: 20, paddingBottom: 22, overflow: 'hidden', gap: 14 },
    headCircle: {
      position: 'absolute',
      top: -70,
      right: -50,
      width: 210,
      height: 210,
      borderRadius: 105,
      backgroundColor: 'rgba(255,255,255,0.10)',
    },
    closeBtn: {
      position: 'absolute',
      right: 16,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.20)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 44 },
    avatar: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { fontSize: 22, fontWeight: '800', color: c.primary },
    headMain: { flex: 1, gap: 8 },
    name: { fontSize: 22, fontWeight: '800', color: c.onPrimary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.22)' },
    chipSolid: { backgroundColor: c.surface },
    chipText: { fontSize: 12, fontWeight: '800', color: c.onPrimary },
    phoneChip: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingLeft: 12,
      paddingRight: 6,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.18)',
    },
    phoneText: { fontSize: 15, fontWeight: '800', color: c.onPrimary },
    callPill: { paddingHorizontal: 12, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.25)' },
    callText: { fontSize: 12, fontWeight: '800', color: c.onPrimary },

    summary: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 16 },
    sumCard: {
      flex: 1,
      minHeight: 112,
      padding: 12,
      gap: 6,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    sumValue: { fontSize: 24, fontWeight: '800', color: c.text, marginTop: 4 },
    sumValueSmall: { fontSize: 14.5, lineHeight: 20, marginTop: 4 },
    sumLabel: { fontSize: 12, color: c.textSecondary, marginTop: 'auto' },

    section: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginTop: 24, marginBottom: 10 },
    sectionText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.6, color: c.primary },
    badge: { minWidth: 22, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    badgeText: { fontSize: 11.5, fontWeight: '800', color: c.primarySoftText },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
    info: {
      width: '48.3%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 10,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    infoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    infoText: { flex: 1, gap: 1 },
    infoLabel: { fontSize: 12, color: c.textSecondary },
    infoValue: { fontSize: 14, fontWeight: '800', color: c.text },

    notes: { paddingHorizontal: 16, gap: 12 },
    noteInput: {
      minHeight: 70,
      padding: 12,
      borderRadius: 14,
      fontSize: 14,
      color: c.text,
      textAlignVertical: 'top',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    saveBtn: { alignSelf: 'flex-end' },
    empty: { fontSize: 13, color: c.textSecondary, paddingVertical: 8 },
    noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    noteAvatar: { width: 32, height: 32, borderRadius: 16, marginTop: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    noteAvatarText: { fontSize: 13, fontWeight: '800', color: c.onPrimary },
    noteCard: {
      flex: 1,
      padding: 12,
      gap: 6,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    noteAuthor: { flexShrink: 1, fontSize: 14, fontWeight: '800', color: c.text },
    noteDate: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    noteDateText: { fontSize: 11.5, color: c.textSecondary },
    noteText: { fontSize: 13.5, color: c.text, lineHeight: 19 },
  });

export default memo(FollowUpDetailScreen);
