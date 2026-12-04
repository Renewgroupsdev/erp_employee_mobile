import {
  DashboardStats,
  DetailSection,
  EditableContact,
  LicenseStatus,
} from './dashboard.types';

/** Alert shows when the license expires within this many days */
export const LICENSE_WARNING_DAYS = 60;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const getGreeting = (date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return 'Good morning,';
  if (h < 17) return 'Good afternoon,';
  return 'Good evening,';
};

export const getInitials = (name: string): string => {
  const parts = name.replace(/[[\]]/g, '').trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');
};

/** "2024-01-15" -> "15 Jan 2024" (or "Jan 2024" with withDay = false) */
export const formatDate = (iso: string, withDay = true): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  const month = MONTHS[d.getMonth()];
  return withDay ? `${d.getDate()} ${month} ${d.getFullYear()}` : `${month} ${d.getFullYear()}`;
};

export const getLicenseStatus = (expiryIso: string, today = new Date()): LicenseStatus => {
  const expiry = new Date(expiryIso);
  if (Number.isNaN(expiry.getTime())) {
    return { daysLeft: 0, expired: false, showAlert: false };
  }
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);
  const daysLeft = Math.ceil((expiry.getTime() - start.getTime()) / 86400000);
  return {
    daysLeft,
    expired: daysLeft < 0,
    showAlert: daysLeft <= LICENSE_WARNING_DAYS,
  };
};

/** 184500 -> "₹1,84,500" (Indian grouping) */
export const formatCurrency = (amount: number): string => {
  const [whole] = Math.round(amount).toString().split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `₹${grouped}`;
};

/** 184500 -> "₹1.8L", 42000 -> "₹42K" (short form for tiles) */
export const formatCurrencyShort = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return `₹${amount}`;
};

export const buildDetailSections = (stats: DashboardStats): DetailSection[] => {
  const hasTreatments = stats.treatmentsDone !== undefined;
  const hasProducts = stats.productsSold !== undefined;
  // Missing optional numbers read as 0 (their cards are hidden below anyway)
  const s = {
    ...stats,
    treatmentsDone: stats.treatmentsDone ?? 0,
    treatmentsInProgress: stats.treatmentsInProgress ?? 0,
    treatmentsScheduled: stats.treatmentsScheduled ?? 0,
    productsSold: stats.productsSold ?? 0,
    productsLowStock: stats.productsLowStock ?? 0,
    productsOutOfStock: stats.productsOutOfStock ?? 0,
  };
  const totalTreatments = s.treatmentsDone + s.treatmentsInProgress + s.treatmentsScheduled;

  const all: DetailSection[] = [
    {
      key: 'attendance',
      title: 'Staff attendance',
      icon: 'attendance',
      tint: 'primary',
      value: `${s.staffPresent}/${s.staffTotal}`,
      caption: `${s.staffOnLeave} on leave · ${s.staffLate} late`,
      rows: [
        { label: 'Total staff', value: `${s.staffTotal}` },
        { label: 'Present', value: `${s.staffPresent}` },
        { label: 'On leave', value: `${s.staffOnLeave}` },
        { label: 'Late check-in', value: `${s.staffLate}` },
        {
          label: 'Absent',
          value: `${Math.max(0, s.staffTotal - s.staffPresent - s.staffOnLeave)}`,
        },
      ],
    },
    {
      key: 'walkIn',
      title: 'Total walk-in',
      icon: 'walkIn',
      tint: 'blue',
      value: `${s.walkInsToday}`,
      caption: `${s.walkInsNew} new · ${s.walkInsReturning} returning`,
      rows: [
        { label: 'Walk-ins today', value: `${s.walkInsToday}` },
        { label: 'New customers', value: `${s.walkInsNew}` },
        { label: 'Returning customers', value: `${s.walkInsReturning}` },
        { label: 'Yesterday', value: `${s.walkInsYesterday}` },
      ],
    },
    {
      key: 'bill',
      title: 'Bills',
      icon: 'bill',
      tint: 'orange',
      value: `${s.billsGenerated}`,
      caption: `${s.billsPending} pending · ${s.billsCancelled} cancelled`,
      rows: [
        { label: 'Bills generated', value: `${s.billsGenerated}` },
        { label: 'Pending', value: `${s.billsPending}` },
        { label: 'Cancelled', value: `${s.billsCancelled}` },
      ],
    },
    {
      key: 'treatment',
      title: 'Treatments',
      icon: 'treatment',
      tint: 'purple',
      value: `${s.treatmentsDone}`,
      caption: `${s.treatmentsInProgress} ongoing · ${s.treatmentsScheduled} scheduled`,
      rows: [
        { label: 'Completed', value: `${s.treatmentsDone}` },
        { label: 'In progress', value: `${s.treatmentsInProgress}` },
        { label: 'Scheduled', value: `${s.treatmentsScheduled}` },
        { label: 'Total today', value: `${totalTreatments}` },
      ],
    },
    {
      key: 'product',
      title: 'Product details',
      icon: 'product',
      tint: 'pink',
      value: `${s.productsSold}`,
      caption: `${s.productsLowStock} low stock · ${s.productsOutOfStock} out`,
      rows: [
        { label: 'Products sold today', value: `${s.productsSold}` },
        { label: 'Low stock items', value: `${s.productsLowStock}` },
        { label: 'Out of stock', value: `${s.productsOutOfStock}` },
      ],
    },
    {
      key: 'payment',
      title: 'Payment details',
      icon: 'payment',
      tint: 'green',
      value: formatCurrencyShort(s.paymentCollected),
      caption: `${formatCurrencyShort(s.paymentDue)} due`,
      rows: [
        { label: 'Total collected', value: formatCurrency(s.paymentCollected) },
        { label: 'Cash', value: formatCurrency(s.paymentCash) },
        { label: 'Card', value: formatCurrency(s.paymentCard) },
        { label: 'UPI', value: formatCurrency(s.paymentUpi) },
        { label: 'Amount due', value: formatCurrency(s.paymentDue) },
      ],
    },
  ];

  return all.filter(
    section =>
      (section.key !== 'treatment' || hasTreatments) && (section.key !== 'product' || hasProducts),
  );
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s-]{7,20}$/;

export type ContactErrors = Partial<Record<keyof EditableContact, string>>;

export const validateContact = (draft: EditableContact): ContactErrors => {
  const errors: ContactErrors = {};
  if (!PHONE_RE.test(draft.phone.trim())) {
    errors.phone = 'Enter a valid mobile number.';
  }
  if (!EMAIL_RE.test(draft.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
};

export const hasContactErrors = (errors: ContactErrors) => Object.values(errors).some(Boolean);
