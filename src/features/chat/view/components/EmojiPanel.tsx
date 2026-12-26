import React, { memo, useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { EMOJI_GROUPS } from '../../model/emoji';
import { BackspaceIcon } from './ChatIcons';

const COLUMNS = 8;
const ROW = 46;
/** Kept while the app runs */
let recent: string[] = [];

interface Props {
  onPick: (emoji: string) => void;
  onBackspace: () => void;
}

const EmojiPanel = ({ onPick, onBackspace }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  // Fixed while the panel is open, so nothing moves under the finger
  const [groups] = useState(() => (recent.length ? [{ key: 'recent', label: 'Recent', icon: '🕘', items: recent }, ...EMOJI_GROUPS] : EMOJI_GROUPS));
  const [open, setOpen] = useState(groups[0].key);
  const group = groups.find(g => g.key === open) ?? groups[0];

  const pickOne = useCallback(
    (e: string) => {
      recent = [e, ...recent.filter(x => x !== e)].slice(0, COLUMNS * 3);
      onPick(e);
    },
    [onPick],
  );
  const renderItem = useCallback(
    ({ item }: { item: string }) => (
      <Pressable onPress={() => pickOne(item)} accessibilityRole="button" accessibilityLabel={item} style={({ pressed }) => [styles.cell, pressed && styles.on]}>
        <Text style={styles.emoji}>{item}</Text>
      </Pressable>
    ),
    [pickOne, styles],
  );

  return (
    <View style={styles.panel}>
      <View style={styles.tabs}>
        {groups.map(g => (
          <Pressable key={g.key} onPress={() => setOpen(g.key)} accessibilityRole="tab" accessibilityLabel={g.label} accessibilityState={{ selected: g.key === group.key }} style={[styles.tab, g.key === group.key && styles.on]}>
            <Text style={styles.tabIcon}>{g.icon}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onBackspace} accessibilityRole="button" accessibilityLabel="Delete" style={({ pressed }) => [styles.tab, pressed && styles.on]}>
          <BackspaceIcon color={colors.textSecondary} />
        </Pressable>
      </View>
      <FlatList
        key={group.key}
        data={group.items}
        keyExtractor={e => e}
        renderItem={renderItem}
        numColumns={COLUMNS}
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
      />
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    panel: { height: 270 },
    tabs: { flexDirection: 'row', paddingVertical: 4 },
    tab: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    tabIcon: { fontSize: 20, color: c.text },
    list: { flex: 1 },
    cell: { width: `${100 / COLUMNS}%`, height: ROW, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    emoji: { fontSize: 27, color: c.text },
    on: { backgroundColor: c.primarySoft },
  });

export default memo(EmojiPanel);
