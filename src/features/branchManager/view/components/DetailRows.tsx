import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { DetailRow } from '../../model/branchManager.types';

interface Props {
  rows: DetailRow[];
}

/** Label / value list shown inside the detail sheet */
const DetailRows = ({ rows }: Props) => {
  const styles = useThemedStyles(makeStyles);

  return (
    <View>
      {rows.map((row, index) => (
        <View key={row.label} style={[styles.row, index === rows.length - 1 && styles.lastRow]}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.value} selectable>
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    lastRow: { borderBottomWidth: 0 },
    label: { fontSize: 12, color: c.textSecondary },
    value: { fontSize: 15, color: c.text, marginTop: 3 },
  });

export default memo(DetailRows);
