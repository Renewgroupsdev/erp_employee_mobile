import React, { memo, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { BuildingIcon, CheckIcon } from '../../../../shared/icons/Icons';
import BottomSheet from '../../../dashboard/components/common/BottomSheet';
import { ALL_BRANCHES, ChatBranch } from '../../model/chat.types';
import { badgeText } from '../../model/chat.utils';
import { MegaphoneIcon } from './ChatIcons';
import GradientFill from './GradientFill';

interface Props {
  visible: boolean;
  branches: ChatBranch[];
  /** The user may write to all branches at once */
  allBranches: boolean;
  /** Branch id or ALL_BRANCHES */
  selected: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/** With more branches there is a search box */
const SEARCH_FROM = 8;

/** Choose the branch whose chat and members are shown */
const BranchSheet = ({ visible, branches, allBranches, selected, onSelect, onClose }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (!visible) {
      setSearch('');
    }
  }, [visible]);
  const q = search.trim().toLowerCase();
  const choose = (id: string) => {
    onSelect(id);
    onClose();
  };

  const row = (id: string, name: string, sub: string, unread = 0) => {
    const on = id === selected;
    const Icon = id === ALL_BRANCHES ? MegaphoneIcon : BuildingIcon;
    return (
      <Pressable
        onPress={() => choose(id)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={unread ? `${name}, ${unread} unread` : name}
        style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          {on ? <GradientFill /> : null}
          <Icon color={on ? colors.onPrimary : colors.link} size={22} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
        </View>
        {on ? <CheckIcon color={colors.link} size={20} strokeWidth={2.8} /> : unread > 0 ? <Text style={styles.badge}>{badgeText(unread)}</Text> : null}
      </Pressable>
    );
  };

  return (
    <BottomSheet visible={visible} title="Select branch" onClose={onClose}>
      {branches.length > SEARCH_FROM ? (
        <TextInput value={search} onChangeText={setSearch} placeholder="Search branch" placeholderTextColor={colors.placeholder} accessibilityLabel="Search branch" autoCorrect={false} style={styles.search} />
      ) : null}
      <FlatList
        data={branches.filter(b => b.name.toLowerCase().includes(q))}
        keyExtractor={b => b.id}
        style={styles.list}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={allBranches && !q ? row(ALL_BRANCHES, 'All branches', `One message to everyone in ${branches.length} branches`) : undefined}
        ListEmptyComponent={<Text style={styles.empty}>No match.</Text>}
        renderItem={({ item: b }) => row(b.id, b.name, `${b.memberCount} members • ${b.onlineCount} online`, b.unread + b.personalUnread)}
      />
    </BottomSheet>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    list: { flexGrow: 0, maxHeight: 400 },
    content: { gap: 6, paddingBottom: 8 },
    search: { minHeight: 46, marginBottom: 10, paddingHorizontal: 16, borderRadius: 23, borderWidth: 1, borderColor: c.inputBorder, fontSize: 15, color: c.text, backgroundColor: c.inputBackground },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 10, borderRadius: 18 },
    rowOn: { backgroundColor: c.primarySoft },
    pressed: { opacity: 0.7 },
    icon: { width: 44, height: 44, borderRadius: 15, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    name: { fontSize: 15.5, fontWeight: '700', color: c.text },
    sub: { marginTop: 2, fontSize: 12.5, color: c.textSecondary },
    badge: { minWidth: 22, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 11, overflow: 'hidden', fontSize: 12, fontWeight: '800', textAlign: 'center', color: '#FFFFFF', backgroundColor: '#D32F2F' },
    empty: { padding: 24, fontSize: 14, textAlign: 'center', color: c.textSecondary },
  });

export default memo(BranchSheet);
