import { AppAlert } from '../../../shared/alert';

/**
 * Placeholder for dashboard taps whose screen is not built yet.
 * Replace the call site with a navigation when the screen exists.
 */
export const showComingSoon = (title: string) =>
  AppAlert.show(title, 'This screen is coming soon.');
