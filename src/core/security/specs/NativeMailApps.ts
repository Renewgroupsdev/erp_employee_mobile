import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Native module spec (Turbo Native Module, codegen). Android only.
 * Android: android/app/src/main/java/com/employee/mail/MailAppsModule.kt
 * (Lives in this folder because package.json "codegenConfig.jsSrcsDir" points here.)
 *
 * After changing this file, rebuild the app (codegen runs during the build).
 */
export interface Spec extends TurboModule {
  /** Installed email apps as JSON: [{ "label": "Gmail", "packageName": "com.google.android.gm" }] */
  getMailApps(): Promise<string>;
  /** Opens that email app (its inbox). false = could not open. */
  openApp(packageName: string): Promise<boolean>;
}

// get (not getEnforcing): a missing native module must not crash the app
export default TurboModuleRegistry.get<Spec>('MailApps');
