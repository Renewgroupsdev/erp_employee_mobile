import React, { memo } from 'react';

import ProfileSummaryCard from '../../../branchManager/view/components/ProfileSummaryCard';
import { useDashboardContext } from '../../viewmodel/DashboardContext';
import { WidgetProps } from '../../types/DashboardTypes';

/** PROFILE_SUMMARY: greeting + name + role + info chips, from the logged-in user */
const ProfileSummaryWidget = (_props: WidgetProps<'PROFILE_SUMMARY'>) => {
  const { greeting, user } = useDashboardContext();
  return <ProfileSummaryCard greeting={greeting} user={user} />;
};

export default memo(ProfileSummaryWidget);
