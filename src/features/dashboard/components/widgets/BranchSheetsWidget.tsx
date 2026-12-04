import React, { memo } from 'react';

import { useProfileSheetsViewModel } from '../../viewmodel/useProfileSheetsViewModel';
import BottomSheet from '../common/BottomSheet';
import EditContactForm from '../common/EditContactForm';
import IdCard from '../common/IdCard';
import { WidgetProps } from '../../types/DashboardTypes';

/**
 * BRANCH_SHEETS (overlay): the employee ID card and edit-contact sheets.
 * Its state lives in useProfileSheetsViewModel.
 */
const BranchSheetsWidget = (_props: WidgetProps<'BRANCH_SHEETS'>) => {
  const vm = useProfileSheetsViewModel();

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
