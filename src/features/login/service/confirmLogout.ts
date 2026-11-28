import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { AppAlert } from '../../../shared/alert';
import { AuthService } from './authService';

/** One logout flow for every screen: confirm, close attendance, back to Login */
export const confirmLogout = () =>
  AppAlert.confirm({
    title: 'Log out?',
    message: 'Your attendance will be closed for today and you will need to log in again.',
    confirmText: 'Log out',
    destructive: true,
    onConfirm: () => {
      AuthService.logout().finally(() => NavigationService.reset(Routes.Login));
    },
  });
