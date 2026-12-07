import { ComponentType } from 'react';

import { WidgetProps, WidgetType } from '../types/DashboardTypes';
import ApprovalsBannerWidget from './widgets/ApprovalsBannerWidget';
import BranchSheetsWidget from './widgets/BranchSheetsWidget';
import BranchInsightsWidget from './widgets/BranchInsightsWidget';
import ProfileSummaryWidget from './widgets/ProfileSummaryWidget';
import QuickActionsWidget from './widgets/QuickActionsWidget';
import CallCenterWidget from './widgets/CallCenterWidget';
import LeadSourcesWidget from './widgets/LeadSourcesWidget';
import StockAlertsWidget from './widgets/StockAlertsWidget';
import WalkInsWidget from './widgets/WalkInsWidget';
import RevenueOverviewWidget from './widgets/RevenueOverviewWidget';
import ApprovalHubWidget from './widgets/ApprovalHubWidget';
import KpiStripWidget from './widgets/KpiStripWidget';
import MyDayWidget from './widgets/MyDayWidget';
import TeamAttendanceWidget from './widgets/TeamAttendanceWidget';
import SectionHeaderWidget from './widgets/SectionHeaderWidget';

/**
 * WIDGET REGISTRY (typed)
 * Widget type -> component. The mapped type makes TypeScript fail the build
 * if a widget type is added to DashboardWidgetConfig without a component here.
 *
 * To add a widget: config type in DashboardTypes.ts, component in ./widgets, one line here.
 */
export const WIDGET_REGISTRY: { [T in WidgetType]: ComponentType<WidgetProps<T>> } = {
  PROFILE_SUMMARY: ProfileSummaryWidget,
  SECTION_HEADER: SectionHeaderWidget,
  APPROVALS_BANNER: ApprovalsBannerWidget,
  BRANCH_INSIGHTS: BranchInsightsWidget,
  BRANCH_SHEETS: BranchSheetsWidget,
  QUICK_ACTIONS: QuickActionsWidget,
  REVENUE_OVERVIEW: RevenueOverviewWidget,
  LEAD_SOURCES: LeadSourcesWidget,
  WALKIN_SUMMARY: WalkInsWidget,
  CALL_CENTER: CallCenterWidget,
  STOCK_ALERTS: StockAlertsWidget,
  APPROVAL_HUB: ApprovalHubWidget,
  MY_DAY: MyDayWidget,
  KPI_STRIP: KpiStripWidget,
  TEAM_ATTENDANCE: TeamAttendanceWidget,
};
