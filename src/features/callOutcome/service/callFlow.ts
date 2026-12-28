import { Linking } from 'react-native';

import { toApiError } from '../../../core/api';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { AppAlert } from '../../../shared/alert';
import { CallAnswer, CallDraft, CallTarget, EMPTY_DRAFT, OpenCall } from '../model/callOutcome.types';
import { CallOutcomeApi } from './callOutcomeApi';
import { callUser, CallStorage } from './callStorage';
import { RecordingAccess } from './recordingAccess';
import { RecordingUploads } from './recordingUploads';

/** The call without an answer. While it is set, the app shows only the Call outcome screen. */
let open: OpenCall | null = null;
/** The user the open call belongs to */
let owner = '';
let starting = false;
let sending = false;
const answeredListeners = new Set<() => void>();

const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const dial = (phone: string) => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);

const forget = async () => {
  open = null;
  await CallStorage.clearOpen(owner).catch(() => undefined);
};

/**
 * CALL FLOW, the same for a lead and a follow-up:
 * call button -> the call is stored -> Call outcome screen + dialer -> answer saved -> screen closes.
 * The screen closes only with an answer. After an app restart enterApp() opens it again.
 *
 *   CallFlow.start(leadTarget(lead));
 */
export const CallFlow = {
  /** Null = no call is waiting for an answer (of the logged-in user) */
  current: (): OpenCall | null => (open && owner === callUser() ? open : null),

  async start(target: CallTarget): Promise<void> {
    if (starting) {
      return; // double tap
    }
    if (!/\d/.test(target.phone)) {
      AppAlert.show('No phone number', `${target.name || 'This lead'} has no phone number.`);
      return;
    }
    starting = true;
    try {
      if (CallFlow.current()) {
        NavigationService.navigate(Routes.CallOutcome); // answer the last call first
        return;
      }
      // Before the call: Android cannot show this question over the dialer. Without it only the recording is missing.
      await RecordingAccess.ask();
      owner = callUser();
      open = { clientId: newClientId(), target, calledAt: new Date().toISOString(), draft: EMPTY_DRAFT };
      // Stored before the dialer opens: Android may close the app while the user is on the call
      await CallStorage.saveOpen(owner, open).catch(() => undefined);
      NavigationService.navigate(Routes.CallOutcome);
      try {
        await dial(target.phone);
      } catch {
        // There was no call, so there is nothing to answer
        await forget();
        NavigationService.goBack();
        AppAlert.show('Could not open the dialer', 'This phone cannot make calls.');
      }
    } finally {
      starting = false;
    }
  },

  /** Calls the same person again; still one answer */
  redial(): void {
    if (open) {
      dial(open.target.phone).catch(() => AppAlert.show('Could not open the dialer', 'This phone cannot make calls.'));
    }
  },

  /** App start and login: is there still a call to answer? */
  async restore(): Promise<OpenCall | null> {
    if (!CallFlow.current()) {
      owner = callUser();
      open = await CallStorage.readOpen(owner);
    }
    return open;
  },

  saveDraft(draft: CallDraft): void {
    if (open) {
      open = { ...open, draft };
      CallStorage.saveOpen(owner, open).catch(() => undefined);
    }
  },

  /** Sends the answer to the server. Throws when it was not saved: the call stays open. */
  async submit(answer: CallAnswer): Promise<void> {
    await CallOutcomeApi.save(answer);
    await CallFlow.finish(answer);
    CallFlow.sendUnsent();
  },

  /** Keeps the answer on the phone and sends it later. Throws when the phone cannot store it. */
  async keep(answer: CallAnswer): Promise<void> {
    await CallStorage.addUnsent(owner, answer);
    await CallFlow.finish(answer);
  },

  async finish(answer: CallAnswer): Promise<void> {
    await RecordingUploads.add(owner, answer, open?.draft ?? EMPTY_DRAFT);
    await forget();
    answeredListeners.forEach(l => l());
  },

  /** Sends the answers that were kept on the phone, then the recordings. Never throws; what fails stays for the next time. */
  async sendUnsent(): Promise<void> {
    if (sending) {
      return;
    }
    sending = true;
    try {
      const user = callUser();
      for (const answer of await CallStorage.readUnsent(user)) {
        if (user !== callUser()) {
          return; // logged out in the meantime
        }
        try {
          await CallOutcomeApi.save(answer);
          await CallStorage.removeUnsent(user, answer.clientId);
        } catch (e) {
          const { status } = toApiError(e);
          if (!status || status === 401 || status === 404 || status >= 500) {
            break; // no connection or server problem: the others would fail too
          }
        }
      }
    } finally {
      sending = false;
    }
    await RecordingUploads.run();
  },

  /** Called after every answer: lists reload with it */
  onAnswered(listener: () => void) {
    answeredListeners.add(listener);
    return () => {
      answeredListeners.delete(listener);
    };
  },
};
