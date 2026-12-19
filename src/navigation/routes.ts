/**
 * Root stack screen names.
 * Bottom tab names are dynamic: they come from the nav config
 * (see navigation/dynamic/navConfigPresets.ts).
 */
export const Routes = {
  Splash: 'Splash',
  Login: 'Login',
  MainTabs: 'MainTabs',
  Profile: 'Profile',
  Notifications: 'Notifications',
  AttendanceHistory: 'AttendanceHistory',
  SectionDetail: 'SectionDetail',
  Approvals: 'Approvals',
  Leads: 'Leads',
  AddLead: 'AddLead',
  FollowUps: 'FollowUps',
  FollowUpDetail: 'FollowUpDetail',
  Appointments: 'Appointments',
  AddAppointment: 'AddAppointment',
  EmployeeForm: 'EmployeeForm',
  Consultation: 'Consultation',
  Customers: 'Customers',
  Treatments: 'Treatments',
  TreatmentForm: 'TreatmentForm',
  AddTreatment: 'AddTreatment',
  Module: 'Module',
  HRManagement: 'HRManagement',
  Inventory: 'Inventory',
  ProductForm: 'ProductForm',
  VendorForm: 'VendorForm',
  PurchaseRequestForm: 'PurchaseRequestForm',
  PurchaseDetail: 'PurchaseDetail',
  PurchaseApproval: 'PurchaseApproval',
  PurchaseInward: 'PurchaseInward',
  StockTransferForm: 'StockTransferForm',
  EmployeeDetail: 'EmployeeDetail',
  Franchise: 'Franchise',
  FranchiseDetail: 'FranchiseDetail',
  Branch: 'Branch',
  BranchDetail: 'BranchDetail',
  CallCenter: 'CallCenter',
  GmailInbox: 'GmailInbox',
  GmailDetail: 'GmailDetail',
  QrScanner: 'QrScanner',
} as const;

export type RouteName = (typeof Routes)[keyof typeof Routes];
