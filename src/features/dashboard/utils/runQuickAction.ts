import { NavigationService } from '../../../navigation/navigationRef';
import { QuickAction } from '../types/DashboardTypes';
import { showComingSoon } from './comingSoon';

/**
 * Does what a quick action says. Used by the dashboard tiles AND the bottom bar's Quick button,
 * so both always behave the same.
 *  - tab:   switch to that bottom tab (`navigateTab` is the caller's navigation)
 *  - route: open that stack screen
 *  - soon:  the screen is not built yet -> "coming soon" message
 */
export const runQuickAction = (action: QuickAction, navigateTab: (tab: string) => void) => {
  const { target } = action;

  if (target.type === 'tab') {
    navigateTab(target.tab);
  } else if (target.type === 'route') {
    if (target.route === 'Profile') {
      // The screen loads the signed-in user; the params only satisfy the route type
      NavigationService.navigate('Profile', { userId: '', name: '' });
    } else {
      NavigationService.navigate(target.route);
    }
  } else {
    showComingSoon(action.label);
  }
};
