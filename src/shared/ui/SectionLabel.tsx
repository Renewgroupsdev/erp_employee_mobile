import React, { ComponentType, memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { ChevronRightIcon, IconProps } from '../icons/Icons';

interface Props {
  title: string;
  /** Count chip after the title */
  count?: number;
  Icon?: ComponentType<IconProps>;
  /**
   * Makes the label a show / hide control: a small round arrow on the right and the whole
   * row tappable. `open` = the content below is visible.
   */
  collapsible?: { open: boolean; onToggle: () => void };
}

/**
 * Small UPPERCASE group label with a count chip and a thin line: "RUNNING LOW  2 ───".
 * With `collapsible` it also has a dropdown arrow that shows / hides the group below it.
 */
const SectionLabel = ({ title, count, Icon, collapsible }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);

  const content = (
    <>
      {Icon ? <Icon color={colors.textSecondary} size={15} strokeWidth={2} /> : null}
      <Text style={styles.title}>{title}</Text>
      {count !== undefined ? (
        <View style={styles.count}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      ) : null}
      <View style={styles.line} />
      {collapsible ? (
        <View style={styles.arrow}>
          <View style={{ transform: [{ rotate: collapsible.open ? '-90deg' : '90deg' }] }}>
            <ChevronRightIcon color={colors.primarySoftText} size={14} strokeWidth={2.6} />
          </View>
        </View>
      ) : null}
    </>
  );

  return collapsible ? (
    <Pressable
      onPress={collapsible.onToggle}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ expanded: collapsible.open }}
      accessibilityLabel={`${title}${count !== undefined ? `, ${count}` : ''}. ${
        collapsible.open ? 'Hide' : 'Show'
      }`}
      style={({ pressed }) => [styles.row, styles.rowTall, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={styles.row} accessibilityRole="header">
      {content}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    // width 100% so it also takes its own line inside a wrapping row
    row: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 7 },
    rowTall: { minHeight: 34 },
    pressed: { opacity: 0.8 },
    title: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.7,
      color: c.textSecondary,
      textTransform: 'uppercase',
    },
    count: {
      minWidth: 20,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
      backgroundColor: c.mutedChip,
      alignItems: 'center',
    },
    countText: { fontSize: 10.5, fontWeight: '800', color: c.textSecondary },
    line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    arrow: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default memo(SectionLabel);
