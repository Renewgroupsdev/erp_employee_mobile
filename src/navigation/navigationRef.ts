import {
  createNavigationContainerRef,
  CommonActions,
  StackActions,
} from '@react-navigation/native';
import { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

type NavigateArgs<T extends keyof RootStackParamList> =
  undefined extends RootStackParamList[T]
    ? [screen: T, params?: RootStackParamList[T]]
    : [screen: T, params: RootStackParamList[T]];

/**
 * Navigate from anywhere (ViewModels, services, API interceptors)
 * without needing the navigation prop.
 */
export const NavigationService = {
  navigate<T extends keyof RootStackParamList>(...args: NavigateArgs<T>) {
    if (navigationRef.isReady()) {
      (navigationRef.navigate as (...a: unknown[]) => void)(...args);
    }
  },

  goBack() {
    if (navigationRef.isReady() && navigationRef.canGoBack()) {
      navigationRef.goBack();
    }
  },

  replace<T extends keyof RootStackParamList>(
    screen: T,
    params?: RootStackParamList[T],
  ) {
    if (navigationRef.isReady()) {
      navigationRef.dispatch(StackActions.replace(screen, params));
    }
  },

  /** Clears history and shows `screen` at once, with `below` under it: Back goes to `below` */
  resetOver<T extends keyof RootStackParamList>(below: keyof RootStackParamList, screen: T, params?: RootStackParamList[T]) {
    if (navigationRef.isReady()) {
      navigationRef.dispatch(CommonActions.reset({ index: 1, routes: [{ name: below }, { name: screen, params }] }));
    }
  },

  /** Clears history, e.g. after login / logout */
  reset<T extends keyof RootStackParamList>(
    screen: T,
    params?: RootStackParamList[T],
  ) {
    if (navigationRef.isReady()) {
      navigationRef.dispatch(
        CommonActions.reset({ index: 0, routes: [{ name: screen, params }] }),
      );
    }
  },
};
