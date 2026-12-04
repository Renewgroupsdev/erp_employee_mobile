import { useEffect, useState } from 'react';

import { FollowUpDetail } from '../model/followUps.types';
import { FollowUpsService } from '../service/followUpsService';

/** Loads one follow-up with its lead details and call notes (for the View screen) */
export const useFollowUpDetail = (followUpId: string) => {
  const [detail, setDetail] = useState<FollowUpDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    FollowUpsService.get(followUpId)
      .then(d => active && setDetail(d))
      .catch(e => active && setError(e instanceof Error ? e.message : 'Could not load the follow-up.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [followUpId]);

  return { detail, loading, error };
};
