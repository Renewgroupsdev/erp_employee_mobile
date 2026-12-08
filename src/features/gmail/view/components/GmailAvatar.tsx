import React, { memo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

const PALETTE = ['#0D6EB8', '#2AAE6A', '#17A497', '#8E44AD', '#D35400', '#C0392B', '#5B6B82', '#B7791F'];

const initialsOf = (name: string) => {
  const parts = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) {
    return '?';
  }
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

const colorOf = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % 1000003;
  }
  return PALETTE[h % PALETTE.length];
};

interface Props {
  name: string;
  /** colour seed (email) */
  seed: string;
  photo?: string | null;
  size?: number;
}

/** Photo when we have one (the account avatar), else coloured initials (Gmail gives no sender photos) */
const GmailAvatar = ({ name, seed, photo, size = 44 }: Props) => {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (photo && !failed) {
    return <Image source={{ uri: photo }} style={box} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />;
  }
  return (
    <View style={[styles.initials, box, { backgroundColor: colorOf(seed) }]}>
      <Text style={[styles.text, { fontSize: size * 0.4 }]}>{initialsOf(name)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  initials: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#FFFFFF', fontWeight: '700' },
});

export default memo(GmailAvatar);
