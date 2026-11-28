import { MOCK_TELECALLER_STATS } from '../model/telecaller.mock';
import { TelecallerStats } from '../model/telecaller.types';

/** Key of the dashboard data source for the telecaller numbers */
export const TELECALLER_STATS_SOURCE = 'telecallerStats';

/**
 * true  = sample numbers (no telecaller endpoint is confirmed yet).
 * false = not connected: the dashboard shows an error until fetch() calls a real endpoint.
 *
 * To connect: add the endpoint to core/api/config.ts (Endpoints), call it with Api.get
 * inside fetch(), map the response to TelecallerStats, and set USE_MOCK = false.
 */
const USE_MOCK = true;

export const TelecallerService = {
  async fetchStats(_signal?: AbortSignal): Promise<TelecallerStats> {
    if (USE_MOCK) {
      return MOCK_TELECALLER_STATS;
    }
    throw new Error('Telecaller dashboard is not connected to the server yet.');
  },
};
