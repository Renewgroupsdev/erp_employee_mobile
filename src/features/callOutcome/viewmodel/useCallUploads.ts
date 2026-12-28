import { useEffect } from 'react';
import { AppState } from 'react-native';

import { CallFlow } from '../service/callFlow';

/** Back from a call: the phone may need a moment to save the recording */
const AGAIN_MS = 15000;

/** Sends waiting answers and recordings each time the app is opened again. Mounted once (MainTabNavigator). */
export const useCallUploads = () =>
  useEffect(() => {
    let again: ReturnType<typeof setTimeout> | undefined;
    const sub = AppState.addEventListener('change', state => {
      clearTimeout(again);
      if (state === 'active') {
        CallFlow.sendUnsent();
        again = setTimeout(CallFlow.sendUnsent, AGAIN_MS);
      }
    });
    return () => {
      clearTimeout(again);
      sub.remove();
    };
  }, []);
