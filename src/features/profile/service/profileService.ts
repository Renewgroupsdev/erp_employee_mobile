import { Api, ENDPOINTS, rolePath } from '../../../core/api';
import { EditableKey, ProfileUser } from '../model/profileModel';

export type ProfileUpdate = Record<EditableKey, string | null>;

/** Server sends the profile as data.item (guide) or data.user (older backend) or data itself */
const pickUser = (res: { data?: Record<string, unknown> } | null | undefined): ProfileUser => {
  const d = (res?.data ?? {}) as Record<string, unknown>;
  const user = (d.item ?? d.user ?? d) as ProfileUser;
  if (!user || typeof user !== 'object' || !('name' in user)) {
    throw new Error('Profile data missing in the server response.');
  }
  return user;
};

export const ProfileService = {
  async get(signal?: AbortSignal) {
    const res = await Api.get<{ data?: Record<string, unknown> }>(rolePath(ENDPOINTS.PROFILE), { signal });
    return pickUser(res);
  },

  async update(body: ProfileUpdate) {
    const res = await Api.put<{ data?: Record<string, unknown> }, ProfileUpdate>(rolePath(ENDPOINTS.PROFILE), body);
    return pickUser(res);
  },
};
