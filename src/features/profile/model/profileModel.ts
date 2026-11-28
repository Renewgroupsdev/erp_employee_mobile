/**
 * Shape of `user` in the profile API response.
 * Only the fields the screen uses are listed.
 */
export interface ProfileUser {
  id: number;
  emp_code: string;
  name: string;
  gender: string | null;
  dob: string | null;
  phone: string;
  secondary_phone: string | null;
  email: string;
  address: string | null;
  blood_group: string | null;
  emergency_contact: string | null;
  profile_photo: string | null;
  designation: string;
  department: string;
  branch: { id: number; name: string } | null;
  reporting_to: string | null;
  join_date: string | null;
  employment_type: string;
  is_wfh: number;
  status: string;
  role_name: string;
  pan: string | null;
  aadhaar_last4: string | null;
  uan: string | null;
  bank_name: string | null;
  account_no_masked: string | null;
  ifsc: string | null;
  salary: {
    basic: number;
    hra: number;
    conveyance: number;
    special: number;
    pf_percent: number;
    esi_applicable: boolean;
    professional_tax: number;
  };
  monthly_gross: number;
  monthly_net: number;
  annual_ctc: number;
}

/** Fields the user may change from the app */
export type EditableKey =
  | 'name'
  | 'gender'
  | 'dob'
  | 'blood_group'
  | 'phone'
  | 'secondary_phone'
  | 'email'
  | 'address'
  | 'emergency_contact';

export type ProfileDraft = Record<EditableKey, string>;
export type ProfileErrors = Partial<Record<EditableKey, string>>;

/** GET / PUT employee/profile */
export interface ProfileResponse {
  success: boolean;
  message: string;
  data: { user: ProfileUser };
}
