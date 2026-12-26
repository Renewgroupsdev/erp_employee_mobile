import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ToastAndroid } from 'react-native';
import { useNavigation, usePreventRemove } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert/AppAlert';
import { GmailDraft, GmailDraftContent, GmailMessage } from '../model/gmail.types';
import { GmailApi, GmailApiError } from '../service/gmailApi';
import { GmailChanges } from '../service/gmailChanges';
import { pickFiles } from '../service/gmailFiles';
import { findBadAddress, splitAddresses } from '../service/gmailMime';

const EMPTY: GmailDraft = { to: '', cc: '', bcc: '', subject: '', body: '', files: [], locked: false };

type Job = 'sending' | 'saving' | 'deleting' | 'attaching';

export type ComposeField = 'to' | 'cc' | 'bcc' | 'subject' | 'body';
const FIELDS: ComposeField[] = ['to', 'cc', 'bcc', 'subject', 'body'];

const toast = (text: string) => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(text, ToastAndroid.SHORT);
  }
};

const keysOf = (d: GmailDraftContent) => d.files.map(f => f.key).join();

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/**
 * New mail, or a saved draft (row = its row in the Drafts folder).
 * Leaving the screen with unsaved text saves it as a draft, like Gmail does.
 */
export const useGmailCompose = (row?: GmailMessage) => {
  const navigation = useNavigation();
  const draftId = row?.draftId ?? null;

  const [draft, setDraft] = useState<GmailDraft>(EMPTY);
  const [loading, setLoading] = useState(draftId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** What runs now: buttons and fields are off meanwhile */
  const [busy, setBusy] = useState<Job | null>(null);
  const [closed, setClosed] = useState(false);
  const busyRef = useRef(false);
  const saved = useRef<GmailDraftContent>(EMPTY);

  const load = useCallback(async () => {
    if (!draftId) {
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const d = await GmailApi.getDraft(draftId);
      saved.current = d;
      setDraft(d);
    } catch (e) {
      setLoadError(messageOf(e, 'Could not open this draft.'));
    } finally {
      setLoading(false);
    }
  }, [draftId]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = useCallback((field: ComposeField, value: string) => {
    setError(null);
    setDraft(d => ({ ...d, [field]: value }));
  }, []);

  const dirty =
    !loading &&
    !loadError &&
    (FIELDS.some(f => draft[f] !== saved.current[f]) || keysOf(draft) !== keysOf(saved.current));

  const badAddress = [draft.to, draft.cc, draft.bcc].map(findBadAddress).find(Boolean);

  /** One action at a time: a second tap on Send must not send twice */
  const run = useCallback(async (kind: Job, job: () => Promise<void>) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(kind);
    setError(null);
    try {
      await job();
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }, []);

  const addFiles = useCallback(() => {
    run('attaching', async () => {
      try {
        const picked = await pickFiles(draft.files.reduce((sum, f) => sum + f.size, 0));
        setDraft(d => ({ ...d, files: [...d.files, ...picked] }));
      } catch (e) {
        setError(messageOf(e, 'Could not attach the file.'));
      }
    });
  }, [draft.files, run]);

  const removeFile = useCallback((key: string) => {
    setError(null);
    setDraft(d => ({ ...d, files: d.files.filter(f => f.key !== key) }));
  }, []);

  /** Saves the draft with its files. Files stay loaded: the save gives them new ids at Gmail. */
  const save = useCallback(async () => {
    const full = { ...draft, files: await GmailApi.loadFiles(draft.files) };
    setDraft(full);
    await GmailApi.saveDraft(full, draftId);
    saved.current = full;
  }, [draft, draftId]);

  // Any way out (arrow, Android back, swipe): save first
  usePreventRemove((dirty || busy !== null) && !closed, ({ data }) => {
    run('saving', async () => {
      try {
        if (badAddress) {
          throw new Error(`Gmail cannot save this email address: ${badAddress}. Correct or remove it first.`);
        }
        await save();
        setClosed(true);
        toast('Draft saved');
      } catch (e) {
        AppAlert.show('Draft not saved', messageOf(e, 'Could not save the draft.'), [
          { text: 'Keep editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
        ]);
      }
    });
  });

  // Must stay below usePreventRemove: its guard has to be off before the screen closes, else the draft is saved again
  useEffect(() => {
    if (closed) {
      navigation.goBack();
    }
  }, [closed, navigation]);

  const send = useCallback(() => {
    if (splitAddresses(draft.to).length === 0) {
      setError('Add at least one email address in To.');
      return;
    }
    if (badAddress) {
      setError(`This email address is not valid: ${badAddress}`);
      return;
    }
    run('sending', async () => {
      try {
        if (draftId) {
          if (dirty) {
            await save();
          }
          await GmailApi.sendDraft(draftId);
          GmailChanges.removed(row?.id ?? '');
        } else {
          await GmailApi.send(draft);
        }
        setClosed(true);
        toast('Email sent');
      } catch (e) {
        // No answer from the server: the mail may have gone out all the same
        const unknown = e instanceof GmailApiError && e.status === undefined;
        setError(
          unknown
            ? 'No answer from Gmail, so the email may already be sent. Check Sent in Gmail before you send it again.'
            : messageOf(e, 'Could not send the email.'),
        );
      }
    });
  }, [draft, draftId, dirty, badAddress, row, run, save]);

  /** Throws the text away. A saved draft is deleted too, forever. */
  const discard = useCallback(() => {
    AppAlert.show('Discard draft?', 'The email and its files are deleted and cannot be restored.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () =>
          run('deleting', async () => {
            try {
              if (draftId) {
                await GmailApi.deleteDraft(draftId);
                GmailChanges.removed(row?.id ?? '');
              }
              setClosed(true);
            } catch (e) {
              setError(messageOf(e, 'Could not delete the draft.'));
            }
          }),
      },
    ]);
  }, [draftId, row, run]);

  const close = useCallback(() => navigation.goBack(), [navigation]);

  return { draft, isDraft: draftId !== null, loading, loadError, error, busy, setField, addFiles, removeFile, load, send, discard, close };
};
