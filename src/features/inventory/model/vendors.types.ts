export type VendorStatus = 'active' | 'inactive';

/** One vendor as the list shows it */
export interface Vendor {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  gst: string;
  address: string;
  status: VendorStatus;
  /** Row actions the server allows for this role */
  canEdit: boolean;
  canDelete: boolean;
}

/** Add / Edit form (everything is text while typing) */
export interface VendorForm {
  name: string;
  gst: string;
  phone: string;
  email: string;
  status: VendorStatus;
  address: string;
}

export interface VendorLookups {
  statuses: { value: string; label: string }[];
}

export const EMPTY_VENDOR_FORM: VendorForm = { name: '', gst: '', phone: '', email: '', status: 'active', address: '' };

/** 15 characters: 2 digits state, 5 letters, 4 digits, 1 letter, 1 entity, Z, 1 check */
export const GST_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
