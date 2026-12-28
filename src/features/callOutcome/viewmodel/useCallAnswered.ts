import { useEffect } from 'react';

import { CallFlow } from '../service/callFlow';

/** Runs `reload` after a call was answered, so the screen under it shows the new state */
export const useCallAnswered = (reload: () => void) => useEffect(() => CallFlow.onAnswered(reload), [reload]);
