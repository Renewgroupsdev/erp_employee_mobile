import React, { memo, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import BottomSheet from '../../../dashboard/components/common/BottomSheet';
import { TrashIcon } from '../../../gmail/view/components/GmailIcons';
import { ChatMessage } from '../../model/chat.types';
import { canEdit, previewText } from '../../model/chat.utils';
import { CopyIcon, EditIcon, PinIcon } from './ChatIcons';
import MenuRow from './MenuRow';

interface Props {
  /** Null = closed */
  message: ChatMessage | null;
  pinned: boolean;
  onEdit: (m: ChatMessage) => void;
  onPin: (m: ChatMessage, on: boolean) => void;
  onDelete: (m: ChatMessage) => void;
  onClose: () => void;
}

const copy = (text: string) => {
  Clipboard.setString(text);
  // Android 13+ shows its own message
  if (Platform.OS === 'android' && Number(Platform.Version) < 33) {
    ToastAndroid.show('Copied', ToastAndroid.SHORT);
  }
};

/** Menu of a long-pressed message. Edit, Pin and Delete are there only when the server allows them for this message. */
const MessageMenu = ({ message, pinned, onEdit, onPin, onDelete, onClose }: Props) => {
  const styles = useThemedStyles(makeStyles);
  // Keeps the content while the sheet slides out
  const [shown, setShown] = useState(message);
  useEffect(() => {
    if (message) {
      setShown(message);
    }
  }, [message]);
  const m = message ?? shown;

  const run = (action: (target: ChatMessage) => void) => () => {
    if (message) {
      action(message);
      onClose();
    }
  };

  const local = m?.status !== undefined;
  return (
    <BottomSheet visible={message !== null} title="Message" onClose={onClose}>
      {m ? (
        <View>
          <Text style={styles.preview} numberOfLines={2}>{previewText(m)}</Text>
          {m.text ? <MenuRow label="Copy" Icon={CopyIcon} onPress={run(x => copy(x.text))} /> : null}
          {canEdit(m) ? <MenuRow label="Edit" Icon={EditIcon} onPress={run(onEdit)} /> : null}
          {!local && m.actions?.includes('pin') ? <MenuRow label={pinned ? 'Unpin' : 'Pin'} Icon={PinIcon} onPress={run(x => onPin(x, !pinned))} /> : null}
          {local || m.actions?.includes('delete') ? <MenuRow label="Delete" Icon={TrashIcon} onPress={run(onDelete)} danger /> : null}
        </View>
      ) : null}
    </BottomSheet>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    preview: { marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, overflow: 'hidden', fontSize: 14, color: c.textSecondary, backgroundColor: c.subtleBackground },
  });

export default memo(MessageMenu);
