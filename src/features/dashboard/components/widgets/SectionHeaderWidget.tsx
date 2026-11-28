import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { WidgetProps } from '../../types/DashboardTypes';

/** SECTION_HEADER: green mark + title, optional chip on the right */
const SectionHeaderWidget = ({ widget }: WidgetProps<'SECTION_HEADER'>) => {
  const styles = useThemedStyles(makeStyles);
  const { title, chip } = widget.settings;

  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionTitleWrap}>
        <View style={styles.sectionMark} />
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {chip ? (
        <View style={styles.todayChip}>
          <Text style={styles.todayText}>{chip}</Text>
        </View>
      ) : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    sectionHead: {
      width: '100%', // own row when placed in the wrapping scroll grid
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: -8,
    },
    sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    // Small leaf-green pill before the title
    sectionMark: { width: 5, height: 18, borderRadius: 3, backgroundColor: c.brandGreen },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: c.text, letterSpacing: -0.2 },
    todayChip: {
      backgroundColor: c.card,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.brandGreenSoft,
    },
    todayText: { fontSize: 12, fontWeight: '600', color: c.brandGreenText },
  });

export default memo(SectionHeaderWidget);
