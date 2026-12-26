import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { ChatEvents } from '../service/chatEvents';

/**
 * Runs `task` when the screen opens, the app comes back to the front or a push says there is a new message, then again `everyMs` after each run ended.
 * Stops while the screen or the app is not visible, or `enabled` is false. `task` must be stable (useCallback) and must not throw.
 */
export const useScreenPolling = (task: () => Promise<void>, everyMs: number, enabled = true) => {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        return undefined;
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      let round = 0;
      const stop = () => {
        round++;
        clearTimeout(timer);
      };
      const run = async () => {
        stop();
        const mine = round;
        await task();
        if (mine === round) {
          timer = setTimeout(run, everyMs);
        }
      };
      run();
      const sub = AppState.addEventListener('change', s => (s === 'active' ? run() : stop()));
      const stopEvents = ChatEvents.onNewMessage(run);
      return () => {
        stop();
        stopEvents();
        sub.remove();
      };
    }, [task, everyMs, enabled]),
  );
};
