import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Native module spec (Turbo Native Module, codegen: specs must be in this folder).
 * Android: android/app/src/main/java/com/employee/push/PushNotificationModule.kt
 * iOS:     none (push is Android only for now)
 *
 * After changing this file, rebuild the app (codegen runs during the build).
 */
export interface Spec extends TurboModule {
  /** Shows a system notification. messageId = the Firebase message id: a tap is then reported by Firebase. */
  show(messageId: string, title: string, body: string): void;
  /** The screen of a tapped notification is ready: removes the cover that hides the old screen (PushCover.kt) */
  uncover(): void;
}

// get (not getEnforcing): a missing native module must not crash the app
export default TurboModuleRegistry.get<Spec>('PushNotification');
