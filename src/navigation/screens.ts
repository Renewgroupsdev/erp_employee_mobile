import { ComponentType } from 'react';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import { withPermissions } from '../core/permissions';
import { Routes } from './routes';
import { RootStackParamList } from './types';

import SplashScreen from '../features/splash/view/SplashScreen';
import LoginScreen from '../features/login/view/LoginScreen';
import MainTabNavigator from './MainTabNavigator';
import ProfileScreen from '../features/profile/view/ProfileScreen';
import AttendanceHistoryScreen from '../features/attendance/view/AttendanceHistoryScreen';
import ApprovalsScreen from '../features/branchManager/view/ApprovalsScreen';
import SectionDetailScreen from '../features/branchManager/view/SectionDetailScreen';
import NotificationsScreen from '../features/branchManager/view/NotificationsScreen';
import LeadsScreen from '../features/leads/view/LeadsScreen';
import AddLeadScreen from '../features/leads/view/AddLeadScreen';
import FollowUpsScreen from '../features/followUps/view/FollowUpsScreen';
import AppointmentsScreen from '../features/appointments/view/AppointmentsScreen';
import AddAppointmentScreen from '../features/appointments/view/AddAppointmentScreen';

type ScreenConfig = {
  [K in keyof RootStackParamList]: {
    name: K;
    component: ComponentType<any>;
    options?: NativeStackNavigationOptions;
  };
}[keyof RootStackParamList];

/**
 * ROOT STACK REGISTRY
 * Tabs are NOT here: they are dynamic (navigation/dynamic/).
 */
export const screens: ScreenConfig[] = [
  {
    name: Routes.Splash,
    component: SplashScreen,
    options: { headerShown: false, gestureEnabled: false, animation: 'fade' },
  },
  {
    name: Routes.Login,
    component: LoginScreen,
    options: { headerShown: false, gestureEnabled: false, animation: 'fade' },
  },
  {
    name: Routes.MainTabs,
    component: MainTabNavigator,
    // Each tab shows its own header
    options: { headerShown: false, animation: 'fade' },
  },
  // Protected routes: the screen is not rendered (and loads nothing) without the permission.
  // This is a UI guard; the backend still authorizes every request.
  {
    name: Routes.Profile,
    component: withPermissions(ProfileScreen, ['profile.view']),
    options: { title: 'Profile' },
  },
  {
    name: Routes.Notifications,
    component: withPermissions(NotificationsScreen, ['notifications.view']),
    options: { title: 'Notifications' },
  },
  {
    name: Routes.AttendanceHistory,
    component: withPermissions(AttendanceHistoryScreen, ['attendance.view']),
    options: { title: 'Attendance history' },
  },
  {
    name: Routes.SectionDetail,
    component: withPermissions(SectionDetailScreen, ['dashboard.view']),
    options: { title: 'Details' },
  },
  {
    name: Routes.Approvals,
    component: withPermissions(ApprovalsScreen, ['approvals.view']),
    options: { title: 'Approvals' },
  },
  {
    name: Routes.Leads,
    component: withPermissions(LeadsScreen, ['leads.view']),
    options: { title: 'Leads' },
  },
  {
    name: Routes.AddLead,
    component: withPermissions(AddLeadScreen, ['leads.view']),
    options: { title: 'Add lead' },
  },
  {
    name: Routes.FollowUps,
    component: withPermissions(FollowUpsScreen, ['followups.view']),
    options: { title: 'Follow-ups' },
  },
  {
    name: Routes.Appointments,
    component: withPermissions(AppointmentsScreen, ['appointments.view']),
    options: { title: 'Appointments' },
  },
  {
    name: Routes.AddAppointment,
    component: withPermissions(AddAppointmentScreen, ['appointments.view']),
    options: { title: 'Add appointment' },
  },
];
