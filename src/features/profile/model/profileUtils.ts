import { EditableKey, ProfileDraft, ProfileErrors, ProfileUser } from './profileModel';

export const EDITABLE_KEYS: EditableKey[] = [
  'name',
  'gender',
  'dob',
  'blood_group',
  'phone',
  'secondary_phone',
  'email',
  'address',
  'emergency_contact',
];

export const toDraft = (u: ProfileUser): ProfileDraft =>
  EDITABLE_KEYS.reduce((acc, key) => {
    acc[key] = (u[key] ?? '') as string;
    return acc;
  }, {} as ProfileDraft);

export const getInitials = (name: string) =>
  name
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');

/** Empty / missing value -> "—" */
export const show = (v?: string | number | null) =>
  v === null || v === undefined || String(v).trim() === '' ? '—' : String(v);

export const formatMoney = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-01" -> "01 Dec 2026" */
export const formatDate = (iso?: string | null) => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '—';
};

const PHONE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOB_RE = /^\d{4}-\d{2}-\d{2}$/;

export const validateDraft = (d: ProfileDraft): ProfileErrors => {
  const e: ProfileErrors = {};
  if (!d.name.trim()) e.name = 'Name is required';
  if (!PHONE_RE.test(d.phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';
  if (d.secondary_phone.trim() && !PHONE_RE.test(d.secondary_phone.trim())) {
    e.secondary_phone = 'Enter a valid 10-digit mobile number';
  }
  if (!EMAIL_RE.test(d.email.trim())) e.email = 'Enter a valid email address';
  if (d.dob.trim() && !DOB_RE.test(d.dob.trim())) e.dob = 'Use format YYYY-MM-DD';
  if (d.emergency_contact.trim() && !PHONE_RE.test(d.emergency_contact.trim())) {
    e.emergency_contact = 'Enter a valid 10-digit mobile number';
  }
  return e;
};

export const hasErrors = (e: ProfileErrors) => Object.values(e).some(Boolean);
