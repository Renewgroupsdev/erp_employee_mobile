import { useCallback, useState } from 'react';

/**
 * Open / closed state of show-hide sections, kept while the app is running
 * (so a section stays as the user left it when they leave the screen and come back).
 * Not saved to the device: the next app start uses each section's default again.
 */
const toggles = new Map<string, boolean>();

export const getSessionToggle = (key: string, defaultOpen: boolean): boolean =>
  toggles.get(key) ?? defaultOpen;

export const setSessionToggle = (key: string, open: boolean) => {
  toggles.set(key, open);
};

/** Forget every remembered choice (used in tests) */
export const resetSessionToggles = () => toggles.clear();

/**
 * `const [open, toggle] = useSessionToggle('stock.low', false)`
 * `key` must be unique per section; `defaultOpen` is the state the first time.
 */
export const useSessionToggle = (key: string, defaultOpen: boolean) => {
  const [open, setOpen] = useState(() => getSessionToggle(key, defaultOpen));

  const toggle = useCallback(() => {
    setOpen(current => {
      const next = !current;
      setSessionToggle(key, next);
      return next;
    });
  }, [key]);

  return [open, toggle] as const;
};
