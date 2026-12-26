import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Native module spec (Turbo Native Module, codegen).
 * Android: android/app/src/main/java/com/employee/security/DeviceSecurityModule.kt
 * iOS:     ios/Employee/RCTDeviceSecurity.mm
 *
 * After changing this file, rebuild the app (codegen runs during the build).
 */
export interface Spec extends TurboModule {
  /** true when a VPN connection is active on the phone */
  isVpnActive(): Promise<boolean>;
  /** Id of this phone for this app. Same after an update or a new login; changes after a factory reset. Empty = not available. */
  getDeviceId(): string;
}

// get (not getEnforcing): a missing native module must not crash the app
export default TurboModuleRegistry.get<Spec>('DeviceSecurity');
