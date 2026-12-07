import { Linking, Platform } from 'react-native';

import { AppAlert } from '../../shared/alert';
import NativeMailApps from '../security/specs/NativeMailApps';

/**
 * iOS has no public API to list installed mail apps or accounts.
 * The only supported way: ask `Linking.canOpenURL` for each known app's URL scheme.
 * Every scheme here MUST also be in Info.plist -> LSApplicationQueriesSchemes.
 * `url` opens the app (inbox), never a compose screen.
 */
const IOS_MAIL_APPS = [
  { name: 'Mail', scheme: 'message://', url: 'message://' },
  { name: 'Gmail', scheme: 'googlegmail://', url: 'googlegmail://' },
  { name: 'Outlook', scheme: 'ms-outlook://', url: 'ms-outlook://' },
  { name: 'Yahoo Mail', scheme: 'ymail://', url: 'ymail://' },
  { name: 'Spark', scheme: 'readdle-spark://', url: 'readdle-spark://' },
  { name: 'Proton Mail', scheme: 'protonmail://', url: 'protonmail://' },
] as const;

interface Choice {
  label: string;
  open: () => void;
}

/** null = this build has no mail module (Android app not rebuilt) */
const installedApps = async (): Promise<Choice[] | null> => {
  if (Platform.OS === 'ios') {
    const checks = await Promise.all(IOS_MAIL_APPS.map(a => Linking.canOpenURL(a.scheme).catch(() => false)));
    return IOS_MAIL_APPS.filter((_, i) => checks[i]).map(a => ({
      label: a.name,
      open: () => {
        Linking.openURL(a.url).catch(() => AppAlert.show(`Could not open ${a.name}`));
      },
    }));
  }

  if (!NativeMailApps) {
    // Native module missing = the Android app was not rebuilt after adding it
    if (__DEV__) {
      console.warn('[email] MailApps native module not found. Rebuild the app (npx react-native run-android).');
    }
    return null;
  }
  try {
    const apps: { label: string; packageName: string }[] = JSON.parse(await NativeMailApps.getMailApps());
    return apps.map(a => ({
      label: a.label,
      open: () => {
        NativeMailApps?.openApp(a.packageName)
          .then(ok => !ok && AppAlert.show(`Could not open ${a.label}`))
          .catch(() => AppAlert.show(`Could not open ${a.label}`));
      },
    }));
  } catch {
    return [];
  }
};

/**
 * Header mail button: opens an email APP (never a web site).
 *  - no email app: a message
 *  - one email app (e.g. only Gmail): opens it directly
 *  - several email apps: a list to choose from
 * Gmail's accounts are switched inside the Gmail app (profile picture, top right):
 * no app can list or pick another app's accounts.
 */
export const openEmailApp = async () => {
  const apps = await installedApps();

  if (apps === null) {
    AppAlert.show('App update needed', 'The email button needs the latest app build. Please reinstall / rebuild the app, then try again.');
    return;
  }
  if (apps.length === 0) {
    AppAlert.show('No email app found', 'Please install or set up an email app (such as Gmail) on this phone.');
    return;
  }
  if (apps.length === 1) {
    apps[0].open();
    return;
  }
  AppAlert.show('Open email', 'Choose an email app.', [
    ...apps.map(c => ({ text: c.label, onPress: c.open })),
    { text: 'Cancel', style: 'cancel' as const },
  ]);
};
