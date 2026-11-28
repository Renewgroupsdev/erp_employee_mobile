import React, { memo } from 'react';

import { useBranchManagerViewModel } from '../../../branchManager/viewmodel/useBranchManagerViewModel';
import BottomSheet from '../../../branchManager/view/components/BottomSheet';
import EditContactForm from '../../../branchManager/view/components/EditContactForm';
import IdCard from '../../../branchManager/view/components/IdCard';
import { WidgetProps } from '../../types/DashboardTypes';

/**
 * BRANCH_SHEETS (overlay): the branch manager's ID card and edit-contact sheets.
 * Branch-manager-only workflow, kept in its own feature module's ViewModel.
 */
const BranchSheetsWidget = (_props: WidgetProps<'BRANCH_SHEETS'>) => {
  const vm = useBranchManagerViewModel();

  return (
    <>
      <BottomSheet visible={vm.sheet === 'idCard'} title="Employee ID card" onClose={vm.closeSheet}>
        <IdCard manager={vm.manager} initials={vm.initials} />
      </BottomSheet>

      <BottomSheet visible={vm.sheet === 'edit'} title="Edit contact details" onClose={vm.closeSheet}>
        <EditContactForm
          draft={vm.draft}
          errors={vm.draftErrors}
          onChange={vm.changeDraft}
          onSave={vm.saveDraft}
        />
      </BottomSheet>
    </>
  );
};

export default memo(BranchSheetsWidget);
