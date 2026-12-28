import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { RecordingFile } from '../../../core/security/specs/NativeCallRecordings';
import type { CallDraft, OpenCall } from '../model/callOutcome.types';
import { inWindow, isAttached } from '../model/recording.utils';
import { RecordingAccess } from '../service/recordingAccess';

/** The phone saves the file a moment after the call: look again while the screen is open */
const LOOK_MS = 3000;

export interface RecordingRow {
  file: RecordingFile;
  attached: boolean;
}

/** Recordings of the open call, for the Call outcome screen */
export const useCallRecordings = (call: OpenCall | null, draft: CallDraft, change: (part: Partial<CallDraft>) => void) => {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [files, setFiles] = useState<RecordingFile[]>([]);
  const calledAt = call?.calledAt;

  const look = useCallback(async () => {
    if (!calledAt || !RecordingAccess.supported || AppState.currentState !== 'active') {
      return;
    }
    const list = await RecordingAccess.list(Date.parse(calledAt) - 2000);
    setAllowed(await RecordingAccess.allowed());
    const mine = (list ?? []).filter(f => inWindow(f, calledAt, Date.now()));
    setFiles(old => (old.map(f => f.id).join() === mine.map(f => f.id).join() ? old : mine));
  }, [calledAt]);

  useEffect(() => {
    look();
    const timer = setInterval(look, LOOK_MS);
    const sub = AppState.addEventListener('change', look);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [look]);

  const allow = useCallback(async () => {
    await RecordingAccess.askOrOpenSettings();
    look();
  }, [look]);

  const { picked = [], removed = [] } = draft;
  const rows: RecordingRow[] = files.map(file => ({ file, attached: isAttached(file, call?.target.phone ?? '', draft) }));
  const toggle = (row: RecordingRow) =>
    row.attached
      ? change({ picked: picked.filter(id => id !== row.file.id), removed: [...removed, row.file.id] })
      : change({ picked: [...picked, row.file.id], removed: removed.filter(id => id !== row.file.id) });

  /** allowed: null = not known yet, or this phone does not support it */
  return { allowed, rows, allow, toggle };
};
