import AsyncStorage from '@react-native-async-storage/async-storage';

import { getSessionUser } from '../../login/model/sessionUser';
import { CallAnswer, OpenCall } from '../model/callOutcome.types';
import { RecordingJob } from '../model/recording.utils';

/** The logged-in user, as part of the storage keys */
export const callUser = () => {
  const u = getSessionUser();
  return String(u?.id ?? u?.emp_code ?? '');
};

/** Per user: on a shared phone nobody gets the call of somebody else */
const openKey = (user: string) => `@calls/open/${user}`;
const unsentKey = (user: string) => `@calls/unsent/${user}`;
const jobsKey = (user: string) => `@calls/recordings/${user}`;

const read = async <T>(key: string): Promise<T | null> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

/** One change of a stored list after the other, so none is overwritten */
let queue: Promise<unknown> = Promise.resolve();
const change = <T>(key: string, next: (list: T[]) => T[]): Promise<void> => {
  const job = queue.then(async () => {
    await AsyncStorage.setItem(key, JSON.stringify(next((await read<T[]>(key)) ?? [])));
  });
  queue = job.catch(() => undefined);
  return job;
};

/** The writes throw when the phone cannot store: the caller must not say "saved" then */
export const CallStorage = {
  readOpen: (user: string) => read<OpenCall>(openKey(user)),
  saveOpen: (user: string, call: OpenCall) => AsyncStorage.setItem(openKey(user), JSON.stringify(call)),
  clearOpen: (user: string) => AsyncStorage.removeItem(openKey(user)),

  readUnsent: async (user: string) => (await read<CallAnswer[]>(unsentKey(user))) ?? [],
  addUnsent: (user: string, a: CallAnswer) => change<CallAnswer>(unsentKey(user), list => [...list.filter(x => x.clientId !== a.clientId), a]),
  removeUnsent: (user: string, clientId: string) => change<CallAnswer>(unsentKey(user), list => list.filter(x => x.clientId !== clientId)),

  readJobs: async (user: string) => (await read<RecordingJob[]>(jobsKey(user))) ?? [],
  saveJob: (user: string, j: RecordingJob) => change<RecordingJob>(jobsKey(user), list => [...list.filter(x => x.clientId !== j.clientId), j]),
  removeJob: (user: string, clientId: string) => change<RecordingJob>(jobsKey(user), list => list.filter(x => x.clientId !== clientId)),
};
