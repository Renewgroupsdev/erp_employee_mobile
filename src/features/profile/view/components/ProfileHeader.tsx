import React, { memo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ProfileUser } from '../../model/profileModel';

interface Props {
  user: ProfileUser;
  initials: string;
}

/** Avatar + name + role + quick chips. */
const ProfileHeader = ({ user, initials }: Props) => {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <View style={styles.avatarRing}>
        {user.profile_photo ? (
          <Image source={{ uri: user.profile_photo }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
        )}
      </View>

      <Text style={styles.name} numberOfLines={2}>
        {user.name}
      </Text>
      <Text style={styles.role}>
        {[user.designation, user.branch?.name].filter(Boolean).join(' • ')}
      </Text>

      <View style={styles.chips}>
        {!!user.status && (
          <View style={[styles.chip, styles.chipGreen]}>
            <View style={styles.dot} />
            <Text style={styles.chipGreenText}>{user.status}</Text>
          </View>
        )}
        {!!user.emp_code && (
          <View style={styles.chip}>
            <Text style={styles.chipText}>{user.emp_code}</Text>
          </View>
        )}
        {user.is_wfh === 1 && (
          <View style={styles.chip}>
            <Text style={styles.chipText}>WFH</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      alignItems: 'center',
      backgroundColor: c.surface,
      borderRadius: 24,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      paddingVertical: 22,
      paddingHorizontal: 16,
    },
    avatarRing: {
      padding: 4,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: c.brandGreen,
      marginBottom: 12,
    },
    avatar: { width: 88, height: 88, borderRadius: 44 },
    avatarFallback: { backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    initials: { fontSize: 30, fontWeight: '800', color: c.onPrimary, letterSpacing: 1 },
    name: { fontSize: 20, fontWeight: '800', color: c.text, textAlign: 'center' },
    role: { fontSize: 14, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.mutedChip,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
    },
    chipText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    chipGreen: { backgroundColor: c.successSoft },
    chipGreenText: { fontSize: 12, fontWeight: '700', color: c.successText },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.onlineDot },
  });

export default memo(ProfileHeader);
