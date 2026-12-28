import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { RecordingFile } from '../../../core/security/specs/NativeCallRecordings';
import { AppAlert } from '../../../shared/alert';
import { RecordingAccess } from '../service/recordingAccess';

const TICK_MS = 250;

export interface PlayerState {
  /** Id of the file, '' = none played yet */
  id: string;
  playing: boolean;
  /** Milliseconds */
  at: number;
}

const NONE: PlayerState = { id: '', playing: false, at: 0 };

/** Play, pause and jump for the recordings of the Call outcome screen. One file at a time. */
export const useRecordingPlayer = () => {
  const [state, setState] = useState(NONE);
  const duration = useRef(0);

  const play = useCallback(async (file: RecordingFile, from: number) => {
    duration.current = file.durationMs;
    // Playing again from the start when it was (almost) at the end
    const at = from >= file.durationMs - TICK_MS ? 0 : Math.max(0, from);
    setState({ id: file.id, playing: false, at });
    if (await RecordingAccess.play(file.uri, at)) {
      setState({ id: file.id, playing: true, at });
    } else if (AppState.currentState === 'active') {
      AppAlert.show('Could not play the recording', 'If you are on a call, end it first and try again.');
    }
  }, []);

  const pause = useCallback(() => {
    RecordingAccess.stop();
    setState(old => ({ ...old, playing: false }));
  }, []);

  const toggle = useCallback(
    (file: RecordingFile) => (state.playing && state.id === file.id ? pause() : play(file, state.id === file.id ? state.at : 0)),
    [state, pause, play],
  );

  const { playing } = state;
  useEffect(() => {
    if (!playing) {
      return;
    }
    let on = true;
    const timer = setInterval(async () => {
      const at = await RecordingAccess.position();
      if (on) {
        // -1: it came to the end, or a call took the sound (then it can go on from there)
        setState(old => (at >= 0 ? { ...old, at } : { ...old, playing: false, at: old.at >= duration.current - 1000 ? 0 : old.at }));
      }
    }, TICK_MS);
    return () => {
      on = false;
      clearInterval(timer);
    };
  }, [playing]);

  // Never plays on when the screen is closed or the app is left
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => next !== 'active' && pause());
    return () => {
      sub.remove();
      RecordingAccess.stop();
    };
  }, [pause]);

  return { state, toggle, play };
};
