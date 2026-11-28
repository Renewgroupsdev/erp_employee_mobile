import { ComponentType } from 'react';

import { WidgetProps, WidgetType } from '../types/DashboardTypes';
import ApprovalsBannerWidget from './widgets/ApprovalsBannerWidget';
import BranchSheetsWidget from './widgets/BranchSheetsWidget';
import CallStatusWidget from './widgets/CallStatusWidget';
import BranchInsightsWidget from './widgets/BranchInsightsWidget';
import ProfileSummaryWidget from './widgets/ProfileSummaryWidget';
import QuickActionsWidget from './widgets/QuickActionsWidget';
import TelecallerOverviewWidget from './widgets/TelecallerOverviewWidget';
import CallCenterWidget from './widgets/CallCenterWidget';
import LeadSourcesWidget from './widgets/LeadSourcesWidget';
import StockAlertsWidget from './widgets/StockAlertsWidget';
import WalkInsWidget from './widgets/WalkInsWidget';
import RevenueOverviewWidget from './widgets/RevenueOverviewWidget';
import SectionHeaderWidget from './widgets/SectionHeaderWidget';
import TaskListWidget from './widgets/TaskListWidget';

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
  TELECALLER_OVERVIEW: TelecallerOverviewWidget,
  CALL_STATUS: CallStatusWidget,
  TASK_LIST: TaskListWidget,
  REVENUE_OVERVIEW: RevenueOverviewWidget,
  LEAD_SOURCES: LeadSourcesWidget,
  WALKIN_SUMMARY: WalkInsWidget,
  CALL_CENTER: CallCenterWidget,
  STOCK_ALERTS: StockAlertsWidget,
};
