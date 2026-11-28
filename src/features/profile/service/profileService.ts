import { Api, ENDPOINTS } from '../../../core/api';
import { EditableKey, ProfileResponse } from '../model/profileModel';

export type ProfileUpdate = Record<EditableKey, string | null>;

export const ProfileService = {
  async get(signal?: AbortSignal) {
    const res = await Api.get<ProfileResponse>(ENDPOINTS.PROFILE, { signal });
    return res.data.user;
  },

  async update(body: ProfileUpdate) {
    const res = await Api.put<ProfileResponse, ProfileUpdate>(ENDPOINTS.PROFILE, body);
    return res.data.user;
  },
};
