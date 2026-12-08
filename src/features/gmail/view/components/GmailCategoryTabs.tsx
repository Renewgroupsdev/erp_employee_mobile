import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CATEGORY_TITLE, GmailCategory } from '../../model/gmail.types';

const TABS: GmailCategory[] = ['primary', 'social', 'promotions'];

interface Props {
  value: GmailCategory;
  onChange: (c: GmailCategory) => void;
}

const GmailCategoryTabs = ({ value, onChange }: Props) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {TABS.map(tab => {
        const on = tab === value;
        return (
          <Pressable
            key={tab}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.tab, on && styles.tabOn]}
          >
            <Text style={[styles.label, on && styles.labelOn]}>{CATEGORY_TITLE[tab]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: c.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    tab: {
      flex: 1,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 20,
      backgroundColor: c.mutedChip,
    },
    tabOn: { backgroundColor: c.primary },
    label: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    labelOn: { color: c.buttonText },
  });

export default memo(GmailCategoryTabs);
