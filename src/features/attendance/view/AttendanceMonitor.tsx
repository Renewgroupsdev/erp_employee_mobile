import React, { memo } from 'react';

import { useRangeMonitor } from '../viewmodel/useRangeMonitor';
import OutOfRangeAlert from './components/OutOfRangeAlert';

/**
 * Invisible app-wide watcher (mounted in MainTabNavigator).
 * Shows the out-of-range alert on ANY tab and logs out after the countdown.
 */
const AttendanceMonitor = () => {
  const monitor = useRangeMonitor();

  return (
    <OutOfRangeAlert
      visible={monitor.visible}
      deadline={monitor.deadline}
      distance={monitor.distance}
      mockDetected={monitor.mockDetected}
      rechecking={monitor.rechecking}
      onRecheck={monitor.recheck}
      onLogout={monitor.logoutNow}
    />
  );
};

export default memo(AttendanceMonitor);
