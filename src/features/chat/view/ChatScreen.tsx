import React, { memo, useCallback, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { ScreenProps } from '../../../navigation/types';
import { AppButton } from '../../../shared/components';
import { UsersIcon } from '../../../shared/icons/Icons';
import { ALL_BRANCHES, ChatPerson } from '../model/chat.types';
import { badgeText } from '../model/chat.utils';
import { ChatTab, useChatHome } from '../viewmodel/useChatHome';
import BranchSheet from './components/BranchSheet';
import ChatHeader from './components/ChatHeader';
import { ChatIcon, ChevronDownIcon, MegaphoneIcon } from './components/ChatIcons';
import ChatThread from './components/ChatThread';
import PeopleList from './components/PeopleList';

/** Branch chat. The permissions of the login decide what is shown: branch list, "All branches", Members tab, or the group chat only. */
const ChatScreen = ({ route }: ScreenProps<'Chat'>) => {
  const vm = useChatHome(route.params);
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [picking, setPicking] = useState(false);
  const closePicker = useCallback(() => setPicking(false), []);
  const { home, branch, all, access, tab } = vm;
  const me = home?.me;

  const ready = home !== null && me !== undefined && (all || branch !== null);
  const branches = home?.branches ?? [];
  const canPick = ready && access.selectBranch && (branches.length > 1 || all);
  /** Unread messages in the branches that are not open now */
  const elsewhere = branches.reduce((sum, b) => (b.id === branch?.id ? sum : sum + b.unread + b.personalUnread), 0);
  const members = branches.reduce((sum, b) => sum + b.memberCount, 0);
  const thread = all
    ? { kind: 'all' as const, id: ALL_BRANCHES, placeholder: 'Message all branches…', hint: `Goes to everyone in all ${branches.length} branches`, emptyText: 'Write one message and everyone in every branch gets it.' }
    : branch && { kind: 'branch' as const, id: branch.id, placeholder: `Message ${branch.name} group…`, hint: `Everyone in the ${branch.name} branch can read this`, emptyText: `No messages yet. Say hello to the ${branch.name} team!` };

  const openTab = (next: ChatTab) => {
    Keyboard.dismiss();
    vm.openTab(next);
  };
  const openPerson = useCallback(
    (p: ChatPerson) => {
      if (me) {
        NavigationService.navigate(Routes.ChatPerson, { me, person: { id: p.id, name: p.name, role: p.role, online: p.online } });
      }
    },
    [me],
  );

  const tabButton = (key: ChatTab, label: string, Icon: typeof UsersIcon, badge = 0) => {
    const on = tab === key;
    const color = on ? colors.primary : colors.onPrimary;
    return (
      <Pressable onPress={() => openTab(key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={badge ? `${label}, ${badge} unread` : label} style={[styles.tab, on && styles.tabOn]}>
        {/* No room for it besides the branch list */}
        {canPick ? null : <Icon color={color} size={18} />}
        <Text style={[styles.tabText, { color }]} numberOfLines={1}>{label}</Text>
        {badge > 0 ? <Text style={styles.badge}>{badgeText(badge)}</Text> : null}
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <ChatHeader
        avatar={<View style={styles.groupIcon}>{all ? <MegaphoneIcon color={colors.onPrimary} size={24} /> : <UsersIcon color={colors.onPrimary} size={24} />}</View>}
        title={all ? 'All Branches' : branch ? `${branch.name} Branch Group` : 'Chat'}
        subtitle={all ? `${members} members • ${branches.length} branches` : branch ? `Private • ${branch.memberCount} members • ${branch.onlineCount} online` : ''}
        locked={ready}
        onClose={NavigationService.goBack}
      >
        {canPick || vm.showPeople ? (
          <View style={styles.bar}>
            {canPick ? (
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  setPicking(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Branch: ${branch?.name ?? 'All branches'}${elsewhere ? `, ${elsewhere} unread in other branches` : ''}. Change`}
                style={({ pressed }) => [styles.select, all && styles.selectWide, pressed && styles.pressed]}
              >
                {all ? <MegaphoneIcon color={colors.onPrimary} size={19} /> : null}
                <Text style={styles.selectText} numberOfLines={1}>{branch?.name ?? 'All branches'}</Text>
                <ChevronDownIcon color={colors.onPrimary} size={18} />
                {elsewhere ? <View style={styles.dot} /> : null}
              </Pressable>
            ) : null}
            {vm.showPeople ? (
              <View style={styles.tabs} accessibilityRole="tablist">
                {tabButton('chat', 'Chat', ChatIcon, tab === 'chat' ? 0 : branch?.unread)}
                {tabButton('people', 'Members', UsersIcon, vm.unread)}
              </View>
            ) : null}
          </View>
        ) : null}
      </ChatHeader>

      {!home || !me || !thread ? (
        <View style={styles.center}>
          {home ? (
            <Text style={styles.message}>You are not in a branch yet, so there is no chat to show.</Text>
          ) : vm.error ? (
            <>
              <Text style={styles.error}>{vm.error}</Text>
              <AppButton title="Retry" onPress={vm.refresh} />
            </>
          ) : (
            <ActivityIndicator size="large" color={colors.primary} />
          )}
        </View>
      ) : (
        <>
          {/* 'padding' on both platforms: Android is edge-to-edge and does not resize for the keyboard */}
          <KeyboardAvoidingView behavior="padding" style={styles.flex}>
            {/* Stays mounted behind the Members tab, so a half-written message is kept */}
            <View style={tab === 'chat' ? styles.flex : styles.hidden}>
              <ChatThread key={`${me}|${thread.kind}|${thread.id}`} {...thread} me={me} visible={tab === 'chat'} />
            </View>
            {tab === 'people' ? <PeopleList people={vm.people} error={vm.peopleError} onRetry={vm.refresh} onOpen={openPerson} onPin={vm.pinPerson} /> : null}
          </KeyboardAvoidingView>

          <BranchSheet visible={picking} branches={home.branches} allBranches={access.allBranches} selected={thread.id} onSelect={vm.selectBranch} onClose={closePicker} />
        </>
      )}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.subtleBackground },
    flex: { flex: 1 },
    hidden: { display: 'none' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    message: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    error: { fontSize: 14, color: c.error, textAlign: 'center' },
    groupIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c.headerButtonBg },
    bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    select: { flexDirection: 'row', alignItems: 'center', gap: 7, width: '40%', minHeight: 48, paddingHorizontal: 13, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', backgroundColor: c.headerButtonBg },
    selectWide: { width: '100%' },
    selectText: { flex: 1, fontSize: 14, fontWeight: '800', color: c.onPrimary },
    dot: { position: 'absolute', top: 0, right: 6, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#D32F2F' },
    pressed: { opacity: 0.7 },
    tabs: { flex: 1, flexDirection: 'row', padding: 4, borderRadius: 24, backgroundColor: c.headerButtonBg },
    tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 40, borderRadius: 20 },
    tabOn: { backgroundColor: '#FFFFFF' },
    tabText: { fontSize: 14, fontWeight: '700' },
    badge: { minWidth: 20, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 10, overflow: 'hidden', fontSize: 11, fontWeight: '800', textAlign: 'center', color: '#FFFFFF', backgroundColor: '#D32F2F' },
  });

export default memo(ChatScreen);
