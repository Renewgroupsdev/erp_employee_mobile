import { ComponentType } from 'react';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import { Routes } from './routes';
import { RootStackParamList } from './types';

import SplashScreen from '../features/splash/view/SplashScreen';
import LoginScreen from '../features/login/view/LoginScreen';
import MainTabNavigator from './MainTabNavigator';
import ProfileScreen from '../features/profile/view/ProfileScreen';
import AttendanceHistoryScreen from '../features/attendance/view/AttendanceHistoryScreen';
import ApprovalsScreen from '../features/approvals/view/ApprovalsScreen';
import SectionDetailScreen from '../features/dashboard/view/SectionDetailScreen';
import NotificationsScreen from '../features/notifications/view/NotificationsScreen';
import CallOutcomeScreen from '../features/callOutcome/view/CallOutcomeScreen';
import LeadsScreen from '../features/leads/view/LeadsScreen';
import AddLeadScreen from '../features/leads/view/AddLeadScreen';
import FollowUpsScreen from '../features/followUps/view/FollowUpsScreen';
import FollowUpDetailScreen from '../features/followUps/view/FollowUpDetailScreen';
import AppointmentsScreen from '../features/appointments/view/AppointmentsScreen';
import ModuleScreen from '../features/modules/view/ModuleScreen';
import ConsultationScreen from '../features/consultation/view/ConsultationScreen';
import AddAppointmentScreen from '../features/appointments/view/AddAppointmentScreen';
import PurchaseApprovalScreen from '../features/inventory/view/PurchaseApprovalScreen';
import PurchaseDetailScreen from '../features/inventory/view/PurchaseDetailScreen';
import PurchaseInwardScreen from '../features/inventory/view/PurchaseInwardScreen';
import StockTransferFormScreen from '../features/inventory/view/StockTransferFormScreen';
import PurchaseRequestFormScreen from '../features/inventory/view/PurchaseRequestFormScreen';
import VendorFormScreen from '../features/inventory/view/VendorFormScreen';
import ProductFormScreen from '../features/inventory/view/ProductFormScreen';
import InventoryScreen from '../features/inventory/view/InventoryScreen';
import EmployeeFormScreen from '../features/hr/view/EmployeeFormScreen';
import OnboardingScreen from '../features/onboarding/view/OnboardingScreen';
import CustomersScreen from '../features/customers/view/CustomersScreen';
import HRManagementScreen from '../features/hr/view/HRManagementScreen';
import FranchiseScreen from '../features/franchise/view/FranchiseScreen';
import FranchiseDetailScreen from '../features/franchise/view/FranchiseDetailScreen';
import BranchScreen from '../features/branch/view/BranchScreen';
import BranchDetailScreen from '../features/branch/view/BranchDetailScreen';
import CallCenterScreen from '../features/callcenter/view/CallCenterScreen';
import EmployeeDetailScreen from '../features/hr/view/EmployeeDetailScreen';
import QrScannerScreen from '../features/qrscanner/view/QrScannerScreen';
import ChatScreen from '../features/chat/view/ChatScreen';
import ChatPersonScreen from '../features/chat/view/ChatPersonScreen';
import GmailComposeScreen from '../features/gmail/view/GmailComposeScreen';
import GmailDetailScreen from '../features/gmail/view/GmailDetailScreen';
import GmailInboxScreen from '../features/gmail/view/GmailInboxScreen';
import TreatmentsScreen from '../features/treatments/view/TreatmentsScreen';
import TreatmentFormScreen from '../features/treatments/view/TreatmentFormScreen';
import AddTreatmentScreen from '../features/customers/view/AddTreatmentScreen';

type ScreenConfig = {
  [K in keyof RootStackParamList]: {
    name: K;
    component: ComponentType<any>;
    options?: NativeStackNavigationOptions | ((p: { route: { params?: object } }) => NativeStackNavigationOptions);
  };
}[keyof RootStackParamList];

/** Screens a push notification can open: no slide animation when it did, so the screen shows at once */
const pushScreen =
  (title: string) =>
  ({ route }: { route: { params?: object } }): NativeStackNavigationOptions =>
    (route.params as { instant?: boolean } | undefined)?.instant ? { title, animation: 'none' } : { title };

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
  {
    name: Routes.Profile,
    component: ProfileScreen,
    options: { title: 'Profile' },
  },
  {
    name: Routes.Notifications,
    component: NotificationsScreen,
    options: pushScreen('Notifications'),
  },
  {
    name: Routes.AttendanceHistory,
    component: AttendanceHistoryScreen,
    options: { title: 'Attendance history' },
  },
  {
    name: Routes.SectionDetail,
    component: SectionDetailScreen,
    options: { title: 'Details' },
  },
  {
    name: Routes.Approvals,
    component: ApprovalsScreen,
    options: pushScreen('Approvals'),
  },
  {
    name: Routes.Leads,
    component: LeadsScreen,
    options: { title: 'Lead Management' },
  },
  {
    name: Routes.AddLead,
    component: AddLeadScreen,
    options: { title: 'Add lead' },
  },
  {
    name: Routes.FollowUpDetail,
    component: FollowUpDetailScreen,
    // Full-screen sheet with its own blue header and close button
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.FollowUps,
    component: FollowUpsScreen,
    options: { title: 'Follow-Ups' },
  },
  {
    name: Routes.Appointments,
    component: AppointmentsScreen,
    options: { title: 'Appointments' },
  },
  {
    name: Routes.Customers,
    component: CustomersScreen,
    options: { title: 'Customer Management' },
  },
  {
    name: Routes.Treatments,
    component: TreatmentsScreen,
    options: { title: 'Treatment Management' },
  },
  {
    name: Routes.TreatmentForm,
    component: TreatmentFormScreen,
    options: { title: 'Create Treatment' },
  },
  {
    name: Routes.AddTreatment,
    component: AddTreatmentScreen,
    options: { title: 'Add Treatment' },
  },
  {
    name: Routes.AddAppointment,
    component: AddAppointmentScreen,
    options: { title: 'Add appointment' },
  },
  {
    name: Routes.Consultation,
    component: ConsultationScreen,
    // Full-screen wizard with its own header and close button
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.EmployeeForm,
    component: EmployeeFormScreen,
    // Full-screen wizard with its own header and close button
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  { name: Routes.Onboarding, component: OnboardingScreen, options: { headerShown: false, animation: 'slide_from_bottom' } },
  { name: Routes.PurchaseApproval, component: PurchaseApprovalScreen, options: { headerShown: false, animation: 'slide_from_bottom' } },
  { name: Routes.PurchaseDetail, component: PurchaseDetailScreen, options: { headerShown: false, animation: 'slide_from_bottom' } },
  { name: Routes.PurchaseInward, component: PurchaseInwardScreen, options: { headerShown: false, animation: 'slide_from_bottom' } },
  { name: Routes.StockTransferForm, component: StockTransferFormScreen, options: { headerShown: false, animation: 'slide_from_bottom' } },
  {
    name: Routes.PurchaseRequestForm,
    component: PurchaseRequestFormScreen,
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.VendorForm,
    component: VendorFormScreen,
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.ProductForm,
    component: ProductFormScreen,
    // Full-screen form with its own header and close button
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.Inventory,
    component: InventoryScreen,
    options: { title: 'Inventory' },
  },
  {
    name: Routes.HRManagement,
    component: HRManagementScreen,
    options: pushScreen('HR Management'),
  },
  {
    name: Routes.EmployeeDetail,
    component: EmployeeDetailScreen,
    // Has its own blue header with a close button
    options: { headerShown: false, animation: 'slide_from_bottom' },
  },
  {
    name: Routes.Franchise,
    component: FranchiseScreen,
    options: { title: 'Franchise Management' },
  },
  {
    name: Routes.FranchiseDetail,
    component: FranchiseDetailScreen,
    options: { title: 'Franchise Details' },
  },
  {
    name: Routes.Branch,
    component: BranchScreen,
    options: { title: 'Branch Management' },
  },
  {
    name: Routes.BranchDetail,
    component: BranchDetailScreen,
    options: { title: 'Branch Details' },
  },
  {
    name: Routes.GmailInbox,
    component: GmailInboxScreen,
    // Draws its own header (title, search, account avatar)
    options: { headerShown: false },
  },
  {
    name: Routes.GmailDetail,
    component: GmailDetailScreen,
    options: { headerShown: false },
  },
  {
    name: Routes.GmailCompose,
    component: GmailComposeScreen,
    options: { headerShown: false },
  },
  {
    name: Routes.Chat,
    component: ChatScreen,
    // Draws its own blue header with a close button
    options: p => ({ ...pushScreen('Chat')(p), headerShown: false }),
  },
  {
    name: Routes.ChatPerson,
    component: ChatPersonScreen,
    options: p => ({ ...pushScreen('Personal chat')(p), headerShown: false }),
  },
  {
    name: Routes.QrScanner,
    component: QrScannerScreen,
    options: { title: 'QR Scanner' },
  },
  {
    name: Routes.CallCenter,
    component: CallCenterScreen,
    options: { title: 'Call Center' },
  },
  {
    name: Routes.CallOutcome,
    component: CallOutcomeScreen,
    // Closes only with an answer: no back button, no swipe back (the screen blocks the Android back button)
    options: { headerShown: false, gestureEnabled: false, animation: 'slide_from_bottom' },
  },
  {
    // ONE reusable screen for every drawer menu item (Lead Management, Inventory, ...)
    name: Routes.Module,
    component: ModuleScreen,
    options: { title: '' },
  },
];
