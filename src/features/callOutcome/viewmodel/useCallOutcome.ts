import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { toApiError } from '../../../core/api';
import { NavigationService } from '../../../navigation/navigationRef';
import { AppAlert } from '../../../shared/alert';
import type { CallNote } from '../../followUps/model/followUps.types';
import { FollowUpsService } from '../../followUps/service/followUpsService';
import { NotificationFlow } from '../../notifications/service/notificationFlow';
import { CallDraft, CallOutcomeOption, EMPTY_DRAFT } from '../model/callOutcome.types';
import { DEFAULT_OUTCOMES, missingIn, toAnswer } from '../model/callOutcome.utils';
import { CallFlow } from '../service/callFlow';
import { CallOutcomeApi } from '../service/callOutcomeApi';

/** State of the Call outcome screen. The screen only draws what this returns. */
export const useCallOutcome = () => {
  // Fixed while the screen is open: it must not go empty during the closing animation
  const [call] = useState(CallFlow.current);
  const [draft, setDraft] = useState<CallDraft>(call?.draft ?? EMPTY_DRAFT);
  const [options, setOptions] = useState<readonly CallOutcomeOption[]>(DEFAULT_OUTCOMES);
  /** Null = not known (a lead has no notes in the API, or they could not be loaded) */
  const [notes, setNotes] = useState<CallNote[] | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const followUpId = call?.target.followUpId;
  useEffect(() => {
    const ctrl = new AbortController();
    CallOutcomeApi.options(ctrl.signal)
      .then(list => list.length && !ctrl.signal.aborted && setOptions(list))
      .catch(() => undefined); // the built-in list stays
    if (followUpId) {
      FollowUpsService.get(followUpId, ctrl.signal)
        .then(f => !ctrl.signal.aborted && setNotes(f.notes))
        .catch(() => undefined);
    }
    return () => ctrl.abort();
  }, [followUpId]);

  const change = useCallback((part: Partial<CallDraft>) => setDraft(old => ({ ...old, ...part })), []);
  useEffect(() => CallFlow.saveDraft(draft), [draft]);

  const option = useMemo(() => options.find(o => o.key === draft.outcome), [options, draft.outcome]);
  const missing = missingIn(draft, option);

  const close = useCallback(() => {
    NavigationService.goBack();
    NotificationFlow.openWaiting();
  }, []);

  const submit = useCallback(async () => {
    // Checked again now: a chosen time may have passed while the screen was open
    const problem = missingIn(draft, option);
    if (busy.current || !call || !option || problem) {
      if (problem) {
        AppAlert.show('Not complete', problem);
      }
      return;
    }
    const answer = toAnswer({ ...call, draft }, option);
    busy.current = true;
    setSaving(true);
    try {
      await CallFlow.submit(answer);
      close();
    } catch (e) {
      const error = toApiError(e);
      if (error.type !== 'unauthorized') {
        // (Session expired: the app opens Login, and this screen again after it)
        AppAlert.show('Answer not saved', `${error.message}\n\nYou can keep the answer on this phone. The app sends it later.`, [
          { text: 'Go back', style: 'cancel' },
          {
            text: 'Keep on phone',
            onPress: () =>
              CallFlow.keep(answer).then(close, () => AppAlert.show('Not saved', 'The phone could not store the answer. Please try again.')),
          },
        ]);
      }
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }, [call, draft, option, close]);

  return { call, draft, change, options, option, notes, missing, saving, submit };
};
