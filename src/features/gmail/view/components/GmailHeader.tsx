import React, { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CloseIcon, RefreshIcon } from '../../../../shared/icons/Icons';
import { SearchIcon } from '../../../../shared/icons/SearchIcon';
import { GmailAccount } from '../../model/gmail.types';
import GmailAvatar from './GmailAvatar';
import { BackIcon } from './GmailIcons';

interface Props {
  title: string;
  account: GmailAccount | null;
  /** applied search text ('' = none) */
  search: string;
  refreshing: boolean;
  onBack: () => void;
  onSearch: (text: string) => void;
  onClearSearch: () => void;
  onRefresh: () => void;
  onAccount: () => void;
}

const GmailHeader = ({ title, account, search, refreshing, onBack, onSearch, onClearSearch, onRefresh, onAccount }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [searching, setSearching] = useState(search.length > 0);
  const [text, setText] = useState(search);

  // applied search changed elsewhere (account switch): follow it
  useEffect(() => {
    setText(search);
    setSearching(search.length > 0);
  }, [search]);

  const iconColor = styles.icon.color as string;
  const close = () => {
    setSearching(false);
    setText('');
    if (search) {
      onClearSearch();
    }
  };

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.row}>
        <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back" style={styles.btn}>
          <BackIcon color={iconColor} />
        </Pressable>

        {searching ? (
          <View style={styles.searchBox}>
            <SearchIcon color={iconColor} size={18} />
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => onSearch(text)}
              placeholder="Search mail  e.g. from:name is:unread"
              placeholderTextColor={styles.placeholder.color as string}
              autoFocus={!search}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search mail"
            />
            {text.length > 0 ? (
              <Pressable onPress={() => onSearch(text)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Search" style={styles.small}>
                <Text style={styles.go}>Go</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={close} hitSlop={6} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.small}>
              <CloseIcon color={iconColor} size={18} />
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={() => setSearching(true)} accessibilityRole="button" accessibilityLabel="Search mail" style={styles.btn}>
              <SearchIcon color={iconColor} size={22} />
            </Pressable>
            <Pressable onPress={onRefresh} disabled={refreshing} accessibilityRole="button" accessibilityLabel="Refresh" style={[styles.btn, refreshing && styles.dim]}>
              <RefreshIcon color={iconColor} size={22} />
            </Pressable>
            <Pressable onPress={onAccount} accessibilityRole="button" accessibilityLabel="Google account" style={styles.btn}>
              {account ? (
                <GmailAvatar name={account.name ?? account.email} seed={account.email} photo={account.photo} size={32} />
              ) : null}
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    header: {
      backgroundColor: c.surface,
      paddingHorizontal: 8,
      paddingBottom: 8,
    },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 2 },
    btn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    dim: { opacity: 0.4 },
    title: { flex: 1, fontSize: 20, fontWeight: '700', color: c.text },
    icon: { color: c.text },
    placeholder: { color: c.placeholder },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: 22,
      backgroundColor: c.inputBackground,
      borderWidth: 1,
      borderColor: c.inputBorder,
    },
    input: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 0 },
    small: { minWidth: 28, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
    go: { fontSize: 13, fontWeight: '700', color: c.primary },
  });

export default memo(GmailHeader);
