import React, { memo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { AppAlert } from '../../../../shared/alert';
import { CloseIcon, UserIcon } from '../../../../shared/icons/Icons';
import { PickerSheet } from '../../../../shared/ui/PickerSheet';
import { ConsultationLookups, FileItem, ProfileData } from '../../model/consultation.types';
import { pickFile } from '../../service/filePicker';
import { ConsultationService } from '../../service/consultationService';
import { IconInput, Labeled, SectionTitle, SelectBox } from '../components/ui';

interface Props {
  appointmentId: string;
  profile: ProfileData;
  lookups: ConsultationLookups;
  onChange: (p: ProfileData) => void;
  errors: Record<string, string>;
}

/** Step 1: who the patient is, a photo, and old reports / prescriptions */
const ProfileStep = ({ appointmentId, profile, lookups, onChange, errors }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [picker, setPicker] = useState<'gender' | 'source' | null>(null);
  const [busy, setBusy] = useState<'photo' | 'history_document' | null>(null);
  const set = <K extends keyof ProfileData>(k: K, v: ProfileData[K]) => onChange({ ...profile, [k]: v });

  const upload = async (kind: FileItem['kind']) => {
    const picked = await pickFile(kind);
    if (!picked) {
      return;
    }
    setBusy(kind);
    try {
      const item = await ConsultationService.upload(appointmentId, kind, picked);
      onChange(kind === 'photo' ? { ...profile, photo: item } : { ...profile, documents: [...profile.documents, item] });
    } catch (e) {
      AppAlert.show('Upload failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (f: FileItem) => {
    try {
      await ConsultationService.removeFile(appointmentId, f.id);
      onChange(f.kind === 'photo' ? { ...profile, photo: null } : { ...profile, documents: profile.documents.filter(d => d.id !== f.id) });
    } catch (e) {
      AppAlert.show('Could not remove', e instanceof Error ? e.message : 'Try again.');
    }
  };

  const sheet =
    picker === 'gender'
      ? { title: 'Gender', options: lookups.genders, selected: profile.gender }
      : picker === 'source'
        ? { title: 'How did you hear about us?', options: lookups.sources, selected: profile.source }
        : null;

  return (
    <View style={styles.wrap}>
      <SectionTitle icon="idCard" title="Profile" />

      <View style={styles.photoRow}>
        <View style={styles.avatar}>
          {profile.photo ? <Image source={{ uri: profile.photo.url }} style={styles.avatarImg} /> : <UserIcon color={colors.onPrimary} size={40} />}
        </View>
        <View style={styles.flex}>
          <Pressable onPress={() => upload('photo')} disabled={busy === 'photo'} accessibilityRole="button" style={styles.outlineBtn}>
            {busy === 'photo' ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.outlineText}>{profile.photo ? 'Change photo' : 'Add profile photo'}</Text>}
          </Pressable>
          {profile.photo ? (
            <Pressable onPress={() => remove(profile.photo as FileItem)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.removeText}>Remove photo</Text>
            </Pressable>
          ) : null}
          <Text style={styles.hint}>JPG / PNG up to 2 MB. On a phone this opens the camera.</Text>
        </View>
      </View>

      <Labeled label="Name" required error={errors.name}>
        <IconInput icon="user" value={profile.name} onChangeText={t => set('name', t)} placeholder="Full name" autoCapitalize="words" invalid={!!errors.name} />
      </Labeled>
      <Labeled label="Mobile No">
        <IconInput icon="phone" value={profile.phone} locked />
      </Labeled>
      <View style={styles.two}>
        <View style={styles.flex}>
          <Labeled label="Age" error={errors.age}>
            <IconInput icon="clock" value={profile.age} onChangeText={t => set('age', t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="Years" invalid={!!errors.age} />
          </Labeled>
        </View>
        <View style={styles.flex}>
          <Labeled label="Gender">
            <SelectBox value={lookups.genders.find(g => g.value === profile.gender)?.label ?? ''} placeholder="Select" onPress={() => setPicker('gender')} />
          </Labeled>
        </View>
      </View>
      <Labeled label="E-mail ID" error={errors.email}>
        <IconInput icon="bell" value={profile.email} onChangeText={t => set('email', t)} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} placeholder="name@example.com" invalid={!!errors.email} />
      </Labeled>
      {lookups.sources.length > 0 ? (
        <Labeled label="How did you hear about us?">
          <SelectBox value={lookups.sources.find(s => s.value === profile.source)?.label ?? ''} placeholder="Select" onPress={() => setPicker('source')} />
        </Labeled>
      ) : null}

      <SectionTitle icon="receipt" title="Patient History Documents" />
      {profile.documents.map(d => (
        <View key={d.id} style={styles.doc}>
          <Text style={styles.docName} numberOfLines={1}>{d.name}</Text>
          <Pressable onPress={() => remove(d)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${d.name}`}>
            <CloseIcon color={colors.textSecondary} size={18} />
          </Pressable>
        </View>
      ))}
      <Pressable onPress={() => upload('history_document')} disabled={busy === 'history_document'} accessibilityRole="button" style={styles.uploadBtn}>
        {busy === 'history_document' ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.outlineText}>Upload reports / prescriptions</Text>}
      </Pressable>
      <Text style={styles.hint}>PDF, JPG or PNG, up to 5 MB each. Lab reports, earlier prescriptions, scans.</Text>

      {sheet ? (
        <PickerSheet
          visible
          title={sheet.title}
          options={sheet.options}
          selected={sheet.selected}
          onSelect={v => set(picker === 'gender' ? 'gender' : 'source', v)}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    wrap: { gap: 14 },
    photoRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
    avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImg: { width: 84, height: 84 },
    outlineBtn: { minHeight: 42, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
    outlineText: { fontSize: 13.5, fontWeight: '800', color: c.text },
    removeText: { marginTop: 6, fontSize: 12.5, fontWeight: '700', color: c.error },
    hint: { fontSize: 11.5, color: c.textSecondary, marginTop: 6 },
    two: { flexDirection: 'row', gap: 12 },
    uploadBtn: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    doc: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: c.subtleBackground },
    docName: { flex: 1, fontSize: 13.5, color: c.text },
  });

export default memo(ProfileStep);
