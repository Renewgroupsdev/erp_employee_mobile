import React, { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { ChevronRightIcon } from '../../../../shared/icons/Icons';
import { AuthUser } from '../../../login/model/auth.types';
import { formatDate } from '../../model/branchManager.utils';

/** Whether the Emp. ID / Branch / Joined strip is open (kept while the app is running) */
let infoOpenForSession = true;

interface Props {
  greeting: string;
  /** The `user` object from the login response (null while loading) */
  user: AuthUser | null;
}

/**
 * Header details, straight from the login response:
 *   Good morning,
 *   Thirumurugan
 *   Branch Manager [· Branch name]
 *   ┌───────────────────────┐
 *   │ Emp. ID │ Branch │ Joined │   (always shown; "—" until the API sends it)
 *   └───────────────────────┘
 * Branch and joined fill in when the API adds `branch.name` / `join_date`.
 */
const ProfileSummaryCard = ({ greeting, user }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppThemeContext();

  // Small dropdown: hides the Emp. ID / Branch / Joined strip to free space for the list.
  // Remembered for this app session, so it stays as the user left it when they come back.
  const [infoOpen, setInfoOpen] = useState(infoOpenForSession);
  const toggleInfo = useCallback(() => {
    setInfoOpen(open => {
      infoOpenForSession = !open;
      return !open;
    });
  }, []);

  const role = user?.role_name ?? user?.role;
  const subtitle = [role, user?.branch?.name].filter(Boolean).join(' · ');

  // All three always show; a value the API doesn't send yet shows as "—"
  const info = [
    { label: 'Emp. ID', value: user?.emp_code },
    { label: 'Branch', value: user?.branch?.name },
    { label: 'Joined', value: user?.join_date ? formatDate(user.join_date, false) : undefined },
  ].map(item => ({ ...item, value: item.value || '—' }));

  return (
    <View>
      <View style={styles.identity}>
        <View style={styles.accentBar} />
        <View style={styles.identityText}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name ?? ''}
          </Text>
          {!!subtitle && (
            <Text style={styles.role} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>

        <Pressable
          onPress={toggleInfo}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityState={{ expanded: infoOpen }}
          accessibilityLabel={infoOpen ? 'Hide employee details' : 'Show employee details'}
          style={styles.dropdown}
        >
          <View style={{ transform: [{ rotate: infoOpen ? '-90deg' : '90deg' }] }}>
            <ChevronRightIcon color={colors.primarySoftText} size={15} strokeWidth={2.6} />
          </View>
        </Pressable>
      </View>

      {infoOpen && (
        <View style={styles.strip}>
          {info.map((item, i) => (
            <View key={item.label} style={[styles.infoItem, i > 0 && styles.infoDivider]}>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {item.value}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    identity: { flexDirection: 'row', gap: 12 },
    // Leaf-green bar, echoing the green leaves / "+" in the logo
    accentBar: { width: 4, borderRadius: 2, backgroundColor: c.brandGreen },
    identityText: { flex: 1 },
    // Small round dropdown button on the right
    dropdown: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    greeting: { color: c.textSecondary, fontSize: 14 },
    name: {
      color: c.text,
      fontSize: 24,
      fontWeight: '700',
      letterSpacing: -0.3,
      marginTop: 2,
    },
    role: { color: c.textSecondary, fontSize: 13.5, marginTop: 4 },

    // Soft brand-blue info card with thin dividers
    strip: {
      flexDirection: 'row',
      marginTop: 16,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: c.primarySoft,
    },
    infoItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4, gap: 3 },
    infoDivider: { borderLeftWidth: 1, borderLeftColor: c.inputBorder },
    infoLabel: {
      color: c.textSecondary,
      fontSize: 10.5,
      fontWeight: '600',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    infoValue: { color: c.primarySoftText, fontSize: 14, fontWeight: '700' },
  });

export default memo(ProfileSummaryCard);
