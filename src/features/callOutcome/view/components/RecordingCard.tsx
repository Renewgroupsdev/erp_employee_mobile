import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../../../core/theme/colors';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { CheckIcon } from '../../../../shared/icons/Icons';
import { formatFullDate } from '../../../followUps/model/followUps.utils';
import { RecordingRow } from '../../viewmodel/useCallRecordings';
import { useRecordingPlayer } from '../../viewmodel/useRecordingPlayer';
import RecordingPlayerBar from './RecordingPlayerBar';

interface Props {
  allowed: boolean;
  rows: RecordingRow[];
  onAllow: () => void;
  onToggle: (row: RecordingRow) => void;
}

/** Call recording: attached by itself when the number matches, otherwise the user chooses. Can be played before it is sent. */
const RecordingCard = ({ allowed, rows, onAllow, onToggle }: Props) => {
  const styles = useThemedStyles(makeStyles);
  const player = useRecordingPlayer();

  if (!allowed) {
    return (
      <View style={styles.row}>
        <Text style={styles.text}>Allow access to audio files to send the recording of this call.</Text>
        <Pressable onPress={onAllow} accessibilityRole="button" accessibilityLabel="Allow access to call recordings" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Allow</Text>
        </Pressable>
      </View>
    );
  }
  if (!rows.length) {
    return (
      <View style={styles.row}>
        <Text style={styles.text}>No recording yet. It appears here after the call, if call recording is on in the phone app.</Text>
      </View>
    );
  }
  return (
    <View style={styles.list}>
      {rows.map(r => {
        const mine = player.state.id === r.file.id;
        return (
          <View key={r.file.id} style={[styles.card, r.attached && styles.rowOn]}>
            <Pressable
              onPress={() => onToggle(r)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: r.attached }}
              accessibilityLabel={`Send recording ${r.file.name}`}
              style={({ pressed }) => [styles.info, pressed && styles.pressed]}
            >
              <View style={styles.flex}>
                <Text style={styles.name} numberOfLines={2}>{r.file.name}</Text>
                <Text style={styles.meta}>{formatFullDate(new Date(r.file.addedAt - r.file.durationMs).toISOString())}</Text>
                <Text style={styles.meta}>{r.attached ? 'Will be sent. Tap to remove.' : 'Not sent. Tap to add it only if it is this call.'}</Text>
              </View>
              <View style={[styles.box, r.attached && styles.boxOn]}>{r.attached ? <CheckIcon color="#FFFFFF" size={14} /> : null}</View>
            </Pressable>
            <RecordingPlayerBar
              playing={mine && player.state.playing}
              at={mine ? player.state.at : 0}
              duration={r.file.durationMs}
              onToggle={() => player.toggle(r.file)}
              onSeek={ms => player.play(r.file, ms)}
            />
          </View>
        );
      })}
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    list: { gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    card: { gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    info: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowOn: { borderColor: c.successText, backgroundColor: c.successSoft },
    text: { flex: 1, fontSize: 13.5, lineHeight: 19, color: c.textSecondary },
    name: { fontSize: 14, fontWeight: '700', color: c.text },
    meta: { fontSize: 12.5, color: c.textSecondary },
    button: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 20, backgroundColor: c.primary },
    buttonText: { fontSize: 14, fontWeight: '800', color: c.onPrimary },
    box: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: c.border },
    boxOn: { borderColor: '#2E7D32', backgroundColor: '#2E7D32' },
    pressed: { opacity: 0.75 },
  });

export default memo(RecordingCard);
