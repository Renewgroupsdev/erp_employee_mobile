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
  Customers: 'Customers',
  AddTreatment: 'AddTreatment',
  Module: 'Module',
} as const;

export type RouteName = (typeof Routes)[keyof typeof Routes];
