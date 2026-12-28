import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/** One audio file made by the call recorder of the phone */
export type RecordingFile = {
  /** Id in the media list of the phone */
  id: string;
  /** content:// address, can be uploaded with FormData */
  uri: string;
  /** File name. Most phones write the number (or the contact name) and the time of the call into it. */
  name: string;
  mimeType: string;
  size: number;
  durationMs: number;
  /** When the file was added to the phone (ms): the end of the call */
  addedAt: number;
};

/**
 * Native module spec (Turbo Native Module, codegen: specs must be in this folder).
 * Android: android/app/src/main/java/com/employee/calls/CallRecordingsModule.kt
 * iOS:     none (an iPhone does not give call recordings to apps)
 *
 * After changing this file, rebuild the app (codegen runs during the build).
 */
export interface Spec extends TurboModule {
  /** Finished call recordings added at or after sinceMs, newest first. Without the audio permission: an empty list. */
  list(sinceMs: number): Promise<RecordingFile[]>;
  /** Plays a file from fromMs and stops the one before. False = it could not start (file gone, or a call is active). */
  play(uri: string, fromMs: number): Promise<boolean>;
  stop(): void;
  /** Where the player is (ms). -1 = nothing is playing. */
  position(): Promise<number>;
}

// get (not getEnforcing): a missing native module must not crash the app
export default TurboModuleRegistry.get<Spec>('CallRecordings');
