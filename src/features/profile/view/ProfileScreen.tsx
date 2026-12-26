import React, { memo, useMemo } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import useAppTheme from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { AppButton } from '../../../shared/components';
import { BuildingIcon, EditIcon, PhoneIcon, UserIcon } from '../../../shared/icons/Icons';
import { formatDate, show } from '../model/profileUtils';
import { ProfileUser } from '../model/profileModel';
import useProfileViewModel, { ProfileViewModel } from '../viewModel/ProfileViewModel';

import DeviceTokenCard from './components/DeviceTokenCard';
import InfoCard, { InfoRow } from './components/InfoCard';
import ProfileHeader from './components/ProfileHeader';

/** Works as a stack screen (Routes.Profile) and as a bottom tab. */
const ProfileScreen = () => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);
  const vm = useProfileViewModel();

  if (!vm.user) {
    return (
      <View style={[styles.screen, styles.center]}>
        {vm.error ? (
          <Pressable onPress={vm.reload} accessibilityRole="button" style={styles.cancelBtn}>
            <Text style={styles.cancelText}>{vm.error} Tap to retry.</Text>
          </Pressable>
        ) : (
          <ActivityIndicator color={colors.textSecondary} />
        )}
      </View>
    );
  }

  return <ProfileContent vm={vm} user={vm.user} />;
};

const ProfileContent = ({ vm, user }: { vm: ProfileViewModel; user: ProfileUser }) => {
  const colors = useAppTheme();
  const styles = useThemedStyles(makeStyles);
  const { editing } = vm;

  const personal = useMemo<InfoRow[]>(
    () => [
      { label: 'Full name', value: show(user.name), field: 'name' },
      { label: 'Gender', value: show(user.gender), field: 'gender' },
      { label: 'Date of birth', value: formatDate(user.dob), field: 'dob', placeholder: 'Select date', date: true },
      { label: 'Blood group', value: show(user.blood_group), field: 'blood_group', placeholder: 'e.g. O+' },
    ],
    [user],
  );

  const contact = useMemo<InfoRow[]>(
    () => [
      { label: 'Mobile', value: show(user.phone), field: 'phone', keyboard: 'phone-pad' },
      { label: 'Alternate mobile', value: show(user.secondary_phone), field: 'secondary_phone', keyboard: 'phone-pad' },
      { label: 'Email', value: show(user.email), field: 'email', keyboard: 'email-address' },
      { label: 'Address', value: show(user.address), field: 'address', multiline: true },
      { label: 'Emergency contact', value: show(user.emergency_contact), field: 'emergency_contact', keyboard: 'phone-pad' },
    ],
    [user],
  );

  const work = useMemo<InfoRow[]>(
    () => [
      { label: 'Employee code', value: show(user.emp_code) },
      { label: 'Designation', value: show(user.designation) },
      { label: 'Department', value: show(user.department) },
      { label: 'Branch', value: show(user.branch?.name) },
      { label: 'Reporting to', value: show(user.reporting_to) },
      { label: 'Employment type', value: show(user.employment_type) },
      { label: 'Joining date', value: formatDate(user.join_date) },
      { label: 'Work from home', value: user.is_wfh == null ? '—' : user.is_wfh === 1 ? 'Yes' : 'No' },
    ],
    [user],
  );

  const shared = { editing, draft: vm.draft, errors: vm.errors, onChange: vm.changeField };

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ProfileHeader user={user} initials={vm.initials} />

          <View style={styles.titleRow}>
            <Text style={styles.sectionTitle}>{editing ? 'Edit details' : 'My details'}</Text>
            {!editing && (
              <Pressable
                onPress={vm.startEdit}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                style={styles.editBtn}
              >
                <EditIcon color={colors.primarySoftText} size={16} strokeWidth={2} />
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            )}
          </View>

          <InfoCard title="Personal" Icon={UserIcon} rows={personal} {...shared} />
          <InfoCard title="Contact" Icon={PhoneIcon} rows={contact} {...shared} />

          {/* Read-only sections are hidden while editing to keep the form short */}
          {!editing && <InfoCard title="Work" Icon={BuildingIcon} rows={work} {...shared} />}
          {__DEV__ && !editing && <DeviceTokenCard />}
        </ScrollView>

        {editing && (
          <View style={styles.actionBar}>
            <Pressable
              onPress={vm.cancelEdit}
              accessibilityRole="button"
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <AppButton
              title={vm.saving ? 'Saving…' : 'Save changes'}
              onPress={vm.save}
              style={styles.saveBtn}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
    center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
    content: { padding: 16, gap: 14, paddingBottom: 28 },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: c.text },
    editBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 36,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    editText: { fontSize: 13, fontWeight: '700', color: c.primarySoftText },
    actionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 16,
      backgroundColor: c.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    cancelBtn: {
      minHeight: 48,
      paddingHorizontal: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.inputBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelText: { fontSize: 15, fontWeight: '600', color: c.text },
    saveBtn: { flex: 1 },
  });

export default memo(ProfileScreen);
