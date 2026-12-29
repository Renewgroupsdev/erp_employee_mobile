import { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { Routes } from './routes';
import type { FollowUpDateFilter } from '../features/followUps/model/followUps.types';
import type { GmailMessage } from '../features/gmail/model/gmail.types';

/** Tabs are dynamic: any tab key, optional params */
export type MainTabParamList = Record<string, Record<string, unknown> | undefined>;

/**
 * Params for every root stack screen.
 * undefined = screen takes no params.
 */
export type RootStackParamList = {
  [Routes.Splash]: undefined;
  [Routes.Login]: undefined;
  [Routes.MainTabs]: NavigatorScreenParams<MainTabParamList> | undefined;
  [Routes.Profile]: { userId: string; name: string };
  /** instant = no slide animation (opened from a push notification) */
  [Routes.Notifications]: { instant?: boolean } | undefined;
  [Routes.AttendanceHistory]: undefined;
  [Routes.SectionDetail]: { sectionKey: string };
  /** type = which tab to open first. instant = no slide animation (opened from a push notification) */
  [Routes.Approvals]: { type?: 'leave' | 'bill' | 'product'; instant?: boolean } | undefined;
  [Routes.Leads]: undefined;
  /** leadId = open that lead (edit); none = add a new lead. readOnly = view only, no Save. */
  [Routes.AddLead]: { leadId?: string; readOnly?: boolean } | undefined;
  /** date = the date filter to start with */
  [Routes.FollowUps]: { date?: FollowUpDateFilter } | undefined;
  [Routes.FollowUpDetail]: { followUpId: string };
  /** today = start with the appointments of today */
  [Routes.Appointments]: { today?: boolean } | undefined;
  /** appointmentId = edit that appointment; none = book a new one */
  [Routes.AddAppointment]: { appointmentId?: string } | undefined;
  [Routes.EmployeeForm]: { employeeId?: string } | undefined;
  /** The employee's own KYC + bank details */
  [Routes.Onboarding]: undefined;
  /** Consultation wizard of one appointment (5 steps) */
  [Routes.Consultation]: { appointmentId: string };
  [Routes.Customers]: undefined;
  [Routes.Treatments]: undefined;
  /** treatmentId = open that treatment; none = create. readOnly = view only. */
  [Routes.TreatmentForm]: { treatmentId?: string; readOnly?: boolean } | undefined;
  [Routes.AddTreatment]: undefined;
  /** moduleKey = a key of MODULES (features/modules/model/modules.ts) */
  [Routes.Module]: { moduleKey: string };
  /** tab = a key of HR_TABS (opened from the drawer sub menu) */
  [Routes.HRManagement]: { tab?: string; at?: number; instant?: boolean } | undefined;
  [Routes.Inventory]: { tab?: string; at?: number; /** barcodes scanned on the scanner screen: opens Purchase Orders to pick the PO to inward */ scanned?: string[] } | undefined;
  [Routes.ProductForm]: { productId?: string } | undefined;
  [Routes.VendorForm]: { vendorId?: string } | undefined;
  [Routes.PurchaseRequestForm]: undefined;
  [Routes.PurchaseDetail]: { tab: string; id: string };
  [Routes.PurchaseApproval]: { tab: string; id: string };
  [Routes.PurchaseInward]: { orderId: string; /** codes scanned on the scanner screen: their products start selected */ scanned?: string[] };
  [Routes.StockTransferForm]: undefined;
  [Routes.EmployeeDetail]: { employeeId: string };
  [Routes.Franchise]: undefined;
  [Routes.FranchiseDetail]: { franchiseId: string };
  [Routes.Branch]: undefined;
  [Routes.BranchDetail]: { branchId: string };
  /** tab = 'overview' | 'history' (opened from the drawer sub menu) */
  [Routes.CallCenter]: { tab?: string; at?: number } | undefined;
  /** The open call comes from CallFlow. Open it with CallFlow.start(). */
  [Routes.CallOutcome]: undefined;
  [Routes.GmailInbox]: undefined;
  [Routes.GmailDetail]: { message: GmailMessage };
  /** draft = a row of the Drafts folder. Nothing = new email. */
  [Routes.GmailCompose]: { draft: GmailMessage } | undefined;
  [Routes.QrScanner]: undefined;
  /** branchId = open that branch (used only when the user may select one). instant = no slide animation (opened from a push notification) */
  [Routes.Chat]: { branchId?: string; instant?: boolean } | undefined;
  /** New message: choose a person of this branch */
  /** Personal chat. me = chat id of the logged-in user, online = known from the Members tab: a push notification has neither */
  [Routes.ChatPerson]: { me?: string; person: { id: string; name: string; role: string; online?: boolean }; instant?: boolean };
};

/** Stack screen props: ({ route, navigation }: ScreenProps<'Profile'>) */
export type ScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

/** Tab screen props (a tab screen can also open stack screens like Profile) */
export type TabScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, string>,
  NativeStackScreenProps<RootStackParamList>
>;

// Makes plain useNavigation() typed everywhere in the app
declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface RootParamList extends RootStackParamList {}
  }
}
