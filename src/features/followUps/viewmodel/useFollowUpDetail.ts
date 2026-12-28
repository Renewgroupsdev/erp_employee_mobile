import { useCallback, useEffect, useState } from 'react';

import { useCallAnswered } from '../../callOutcome/viewmodel/useCallAnswered';
import { FollowUpDetail } from '../model/followUps.types';
import { FollowUpsService } from '../service/followUpsService';

/** Loads one follow-up with its lead details and call notes (for the View screen) */
export const useFollowUpDetail = (followUpId: string) => {
  const [detail, setDetail] = useState<FollowUpDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    FollowUpsService.get(followUpId, ctrl.signal)
      .then(setDetail)
      .catch(e => {
        if (!ctrl.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load the follow-up.');
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
        }
      });
    return () => ctrl.abort();
  }, [followUpId, reloadKey]);

  const retry = useCallback(() => setReloadKey(k => k + 1), []);

  useCallAnswered(retry);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  /** POST follow-ups/{id}/notes; returns true when saved */
  const addNote = useCallback(
    async (text: string) => {
      setSaving(true);
      setSaveError(null);
      try {
        setDetail(await FollowUpsService.addNote(followUpId, { text }));
        return true;
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : 'Could not save the note.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [followUpId],
  );

  return { detail, loading, error, retry, addNote, saving, saveError };
};
