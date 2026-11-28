import { BranchManagerProfile, ManagerNotification } from './branchManager.types';

/**
 * SAMPLE DATA
 * Replace with your API response in useBranchManagerViewModel.
 */
export const MOCK_MANAGER: BranchManagerProfile = {
  clinicName: 'Renew Plus',
  firstName: 'John',
  fullName: 'John Doe',
  role: 'Branch Manager',
  onDuty: true,

  employeeId: 'EMP-0000',
  branchCode: 'BR-000',
  joined: '2024-01-15',

  phone: '+91 98765 43210',
  email: 'john.doe@renewplus.com',
  extension: 'Ext. 204',

  emergencyName: 'Jane Doe',
  emergencyRelation: 'Spouse',
  emergencyPhone: '+91 91234 56780',

  qualification: 'MBA Healthcare Management',
  licenseNo: 'REG-4589123',
  licenseExpiry: '2027-01-10',
  experience: '9 years',

  branchName: 'Main Branch',
  city: 'Mumbai',
  branchType: 'Multi-speciality clinic',
  workingDays: 'Mon – Sat',
  workingHours: '09:00 – 18:00',
  reportsTo: 'Regional Manager',

  accessRole: 'Admin',
  permissions: 'Staff, Patients, Appointments, Inventory, Reports',
  twoFactor: true,
  lastLogin: 'Today, 08:42',
};

export const MOCK_NOTIFICATIONS: ManagerNotification[] = [
  {
    id: '1',
    title: 'License renewal reminder',
    body: 'Your registration expires soon. Upload the renewed copy.',
    time: '2h ago',
    read: false,
  },
  {
    id: '2',
    title: 'Staff leave request',
    body: 'A nurse requested leave for tomorrow.',
    time: '5h ago',
    read: false,
    approvalType: 'leave',
  },
  {
    id: '3',
    title: 'Low stock alert',
    body: 'Paracetamol 500mg is below the minimum level. A stock request is waiting.',
    time: 'Yesterday',
    read: false,
    approvalType: 'product',
  },
  {
    id: '4',
    title: 'Discount approval needed',
    body: 'INV-2045 needs your approval for a 10% discount.',
    time: 'Yesterday',
    read: true,
    approvalType: 'bill',
  },
];
