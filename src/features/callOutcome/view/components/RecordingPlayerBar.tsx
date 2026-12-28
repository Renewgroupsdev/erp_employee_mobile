import React, { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { ThemeColors } from '../../../../core/theme/colors';
import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { durationLabel } from '../../model/recording.utils';

interface Props {
  playing: boolean;
  at: number;
  duration: number;
  onToggle: () => void;
  onSeek: (ms: number) => void;
}

/** Play / pause, the time, and a bar: a tap on it jumps to that place */
const RecordingPlayerBar = ({ playing, at, duration, onToggle, onSeek }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const part = duration > 0 ? Math.min(1, at / duration) : 0;

  return (
    <View style={styles.row}>
      <Pressable onPress={onToggle} hitSlop={6} accessibilityRole="button" accessibilityLabel={playing ? 'Pause recording' : 'Play recording'} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.onPrimary}>
          {playing ? (
            <>
              <Rect x="5" y="4" width="5" height="16" rx="1.5" />
              <Rect x="14" y="4" width="5" height="16" rx="1.5" />
            </>
          ) : (
            <Path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" />
          )}
        </Svg>
      </Pressable>
      <Pressable
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onPress={e => width > 0 && onSeek((e.nativeEvent.locationX / width) * duration)}
        accessibilityLabel="Recording position"
        style={styles.seek}
      >
        {/* pointerEvents: the tap position must be measured on the whole bar */}
        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.fill, { width: `${part * 100}%` }]} />
        </View>
      </Pressable>
      <Text style={styles.time}>{durationLabel(at)} / {durationLabel(duration)}</Text>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    button: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    pressed: { opacity: 0.75 },
    seek: { flex: 1, height: 42, justifyContent: 'center' },
    track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: c.border },
    fill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
    time: { fontSize: 12.5, fontWeight: '700', color: c.textSecondary, fontVariant: ['tabular-nums'] },
  });

export default memo(RecordingPlayerBar);
