import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';

const COLORS = ['#0D6EB8', '#4E3591', '#0E6476', '#8A3F0A', '#14663D', '#8E2443'];

/** The same person always gets the same color */
export const colorOf = (id: string) => COLORS[[...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 0) % COLORS.length];

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('') || '?';

const PersonAvatar = ({ id, name, online, size = 44 }: { id: string; name: string; online?: boolean; size?: number }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: colorOf(id) }]}>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initialsOf(name)}</Text>
      {online ? <View style={styles.dot} /> : null}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    circle: { alignItems: 'center', justifyContent: 'center' },
    text: { color: '#FFFFFF', fontWeight: '800' },
    dot: { position: 'absolute', right: 0, bottom: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: c.surface, backgroundColor: c.onlineDot },
  });

export default memo(PersonAvatar);
