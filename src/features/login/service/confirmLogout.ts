import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { AppAlert } from '../../../shared/alert';
import { AuthService } from './authService';

let busy = false; // one logout at a time

const runLogout = async (mustCheckOut: boolean) => {
  if (busy) {
    return;
  }
  busy = true;
  try {
    await AuthService.logout({ mustCheckOut });
    NavigationService.reset(Routes.Login);
  } catch (e) {
    if (!mustCheckOut) {
      NavigationService.reset(Routes.Login);
      return;
    }
    const why = e instanceof Error ? e.message : 'Something went wrong.';
    AppAlert.show('Check out failed', `${why}\n\nYou are still logged in and checked in.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out anyway', style: 'destructive', onPress: () => runLogout(false) },
      { text: 'Try again', onPress: () => runLogout(true) },
    ]);
  } finally {
    busy = false;
  }
};

/** One logout flow for every screen: confirm, check out, log out, back to Login */
export const confirmLogout = () =>
  AppAlert.confirm({
    title: 'Log out?',
    message: 'If you are checked in, you will be checked out. After you log in again, mark attendance to start again.',
    confirmText: 'Log out',
    destructive: true,
    onConfirm: () => runLogout(true),
  });
