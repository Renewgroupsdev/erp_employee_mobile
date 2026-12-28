import { Linking, PermissionsAndroid, Platform } from 'react-native';

import NativeCallRecordings, { RecordingFile } from '../../../core/security/specs/NativeCallRecordings';

/** Android 13+ has its own permission for audio files */
const PERMISSION =
  Number(Platform.Version) >= 33 ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

/** Reads the files of the phone's own call recorder. Android only. */
export const RecordingAccess = {
  supported: Platform.OS === 'android' && NativeCallRecordings !== null,

  async allowed(): Promise<boolean> {
    return RecordingAccess.supported && PermissionsAndroid.check(PERMISSION).catch(() => false);
  },

  /** Shows the permission question of Android (it does so at most twice). Never throws. */
  async ask(): Promise<boolean> {
    if (!RecordingAccess.supported) {
      return false;
    }
    const answer = await PermissionsAndroid.request(PERMISSION).catch(() => null);
    return answer === PermissionsAndroid.RESULTS.GRANTED;
  },

  /** From a button: when Android no longer asks, the settings of the app are opened */
  async askOrOpenSettings(): Promise<boolean> {
    const answer = await PermissionsAndroid.request(PERMISSION).catch(() => null);
    if (answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Linking.openSettings().catch(() => undefined);
    }
    return answer === PermissionsAndroid.RESULTS.GRANTED;
  },

  /** Null = could not be read (no permission): that is not the same as "no files" */
  async list(sinceMs: number): Promise<RecordingFile[] | null> {
    if (!(await RecordingAccess.allowed())) {
      return null;
    }
    return NativeCallRecordings!.list(sinceMs).catch(() => null);
  },

  /** False = it could not start */
  play: async (uri: string, fromMs: number): Promise<boolean> => (await NativeCallRecordings?.play(uri, fromMs).catch(() => false)) ?? false,
  stop: () => NativeCallRecordings?.stop(),
  /** Milliseconds, -1 = nothing is playing */
  position: async (): Promise<number> => (await NativeCallRecordings?.position().catch(() => -1)) ?? -1,
};
