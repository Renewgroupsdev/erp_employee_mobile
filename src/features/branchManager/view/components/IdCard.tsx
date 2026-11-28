import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BranchManagerProfile } from '../../model/branchManager.types';
import { formatDate } from '../../model/branchManager.utils';

interface Props {
  manager: BranchManagerProfile;
  initials: string;
}

/** Digital employee ID card */
const IdCard = ({ manager, initials }: Props) => {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.card}>
      <Text style={styles.clinic}>{manager.clinicName}</Text>

      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.name}>{manager.fullName}</Text>
          <Text style={styles.role}>{manager.role}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.label}>Employee ID</Text>
          <Text style={styles.value}>{manager.employeeId}</Text>
        </View>
        <View>
          <Text style={styles.label}>Branch</Text>
          <Text style={styles.value}>{manager.branchCode}</Text>
        </View>
        <View>
          <Text style={styles.label}>Since</Text>
          <Text style={styles.value}>{formatDate(manager.joined, false)}</Text>
        </View>
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { backgroundColor: c.primary, borderRadius: 20, padding: 20 },
    clinic: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 18,
      backgroundColor: c.headerButtonBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: c.onPrimary, fontSize: 22, fontWeight: '700' },
    flex: { flex: 1 },
    name: { color: c.onPrimary, fontSize: 19, fontWeight: '700' },
    role: { color: c.onPrimaryMuted, fontSize: 13, marginTop: 2 },
    footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
    label: { color: c.onPrimaryMuted, fontSize: 11 },
    value: { color: c.onPrimary, fontSize: 14, fontWeight: '600', marginTop: 2 },
  });

export default memo(IdCard);
