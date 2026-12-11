import { Gender } from './appointments';

/** One option of a dropdown served by the API */
export interface Option {
  value: string;
  label: string;
}

export type LocationKind = 'branch' | 'franchise';

/** Dropdown data of the Add / Edit appointment form (GET appointments/form) */
export interface AppointmentLookups {
  genders: Option[];
  sources: Option[];
  /** Branch / Franchise switch */
  kinds: Option[];
  /** Locations of each kind the role may book for */
  locations: Record<LocationKind, Option[]>;
  slotMinutes: number;
  /** How many days ahead the date strip shows (today included) */
  bookingWindowDays: number;
  defaultKind: LocationKind;
  defaultLocationId: string;
}

/** What the form holds (everything as text, like the inputs) */
export interface AppointmentFormValues {
  phone: string;
  name: string;
  email: string;
  gender: Gender | '';
  age: string;
  address: string;
  pincode: string;
  source: string;
  kind: LocationKind;
  locationId: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
  doctorId: string;
  notes: string;
}

export type SlotState = 'free' | 'booked' | 'past' | 'no_doctor';

export interface Slot {
  /** "HH:mm" */
  time: string;
  state: SlotState;
  /** Doctors free for this slot (empty unless state is free) */
  doctors: Option[];
}

export interface Period {
  key: string;
  label: string;
  range: string;
  free: number;
  slots: Slot[];
}

/** GET appointments/availability */
export interface Availability {
  slotMinutes: number;
  periods: Period[];
  /** Server message, e.g. "8 earlier slots today have passed." */
  notice: string;
}

/** Details of a returning visitor (GET appointments/lookup), null = new visitor */
export type VisitorProfile = Partial<
  Pick<AppointmentFormValues, 'name' | 'email' | 'gender' | 'age' | 'address' | 'pincode' | 'source'>
>;

export const STATE_LABEL: Record<SlotState, string> = {
  free: 'Free',
  booked: 'Booked',
  past: 'Passed',
  no_doctor: 'No doctor free',
};
