import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert';
import { EditableKey, ProfileDraft, ProfileErrors, ProfileUser } from '../model/profileModel';
import { getInitials, hasErrors, toDraft, validateDraft } from '../model/profileUtils';
import { ProfileService } from '../service/profileService';

const EMPTY_DRAFT: ProfileDraft = {
  name: '',
  gender: '',
  dob: '',
  blood_group: '',
  phone: '',
  secondary_phone: '',
  email: '',
  address: '',
  emergency_contact: '',
};

/**
 * Profile logic.
 * Loads the profile from the API every time the screen/tab gets focus.
 */
const useProfileViewModel = () => {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const hasUser = useRef(false);

  const load = useCallback(async () => {
    // Spinner only on the first load; later refreshes happen silently
    if (!hasUser.current) {
      setLoading(true);
    }
    try {
      const fresh = await ProfileService.get();
      hasUser.current = true;
      setUser(fresh);
      setError(null);
    } catch (e) {
      // Keep showing the old data if we already have some
      if (!hasUser.current) {
        setError(e instanceof Error ? e.message : 'Could not load your profile.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Runs every time this screen / tab is focused
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const initials = useMemo(() => getInitials(user?.name ?? '') || 'U', [user?.name]);

  const startEdit = useCallback(() => {
    if (!user) {
      return;
    }
    setDraft(toDraft(user));
    setErrors({});
    setEditing(true);
  }, [user]);

  const cancelEdit = useCallback(() => {
    setErrors({});
    setEditing(false);
  }, []);

  const changeField = useCallback((key: EditableKey, value: string) => {
    setDraft(prev => ({ ...prev, [key]: value }));
    setErrors(prev => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const save = useCallback(async () => {
    const found = validateDraft(draft);
    setErrors(found);
    if (hasErrors(found) || saving) {
      return;
    }
    const clean = (v: string) => (v.trim() === '' ? null : v.trim());
    setSaving(true);
    try {
      const updated = await ProfileService.update({
        name: draft.name.trim(),
        gender: clean(draft.gender),
        dob: clean(draft.dob),
        blood_group: clean(draft.blood_group),
        phone: draft.phone.trim(),
        secondary_phone: clean(draft.secondary_phone),
        email: draft.email.trim(),
        address: clean(draft.address),
        emergency_contact: clean(draft.emergency_contact),
      });
      setUser(updated);
      setEditing(false);
    } catch (e) {
      AppAlert.show(
        'Could not save',
        e instanceof Error ? e.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }, [draft, saving]);

  return {
    user,
    loading,
    error,
    saving,
    reload: load,
    initials,
    editing,
    draft,
    errors,
    startEdit,
    cancelEdit,
    changeField,
    save,
  };
};

export type ProfileViewModel = ReturnType<typeof useProfileViewModel>;

export default useProfileViewModel;
