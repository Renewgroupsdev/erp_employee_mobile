import React, { ComponentType, memo } from 'react';

import { useDashboardContext } from '../viewmodel/DashboardContext';
import { DashboardWidgetConfig, WidgetPlacement } from '../types/DashboardTypes';
import { WIDGET_REGISTRY } from './widgetRegistry';

const renderWidget = (widget: DashboardWidgetConfig) => {
  // A config (e.g. one day sent by a server) may name a type this build does not have
  const Component = (WIDGET_REGISTRY as Record<string, ComponentType<{ widget: DashboardWidgetConfig }>>)[
    widget.type
  ];
  if (!Component) {
    if (__DEV__) {
      console.warn(`[dashboard] Unknown widget type "${widget.type}" (${widget.key}). Skipped.`);
    }
    return null;
  }
  return <Component key={widget.key} widget={widget} />;
};

interface Props {
  placement: WidgetPlacement;
}

/**
 * Draws the dashboard's widgets for one placement, in config order.
 * Permission filtering is already done by the ViewModel (context.widgets).
 * Returns a fragment, so the parent's layout (gap, flex) applies to the widgets directly.
 */
const DashboardRenderer = ({ placement }: Props) => {
  const { widgets } = useDashboardContext();
  return <>{widgets.filter(w => w.placement === placement).map(renderWidget)}</>;
};

export default memo(DashboardRenderer);
