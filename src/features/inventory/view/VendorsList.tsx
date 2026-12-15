import React, { memo, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';

import { Vendor } from '../model/vendors.types';
import { VendorsService } from '../service/vendorsService';
import ResourceList from './components/ResourceList';
import VendorCard from './components/VendorCard';

/** Vendor Management list: the shared ResourceList with the vendor card. */
const VendorsList = ({ onCreateAllowed }: { onCreateAllowed?: (allowed: boolean) => void }) => {
  const navigation = useNavigation<{ navigate: (route: string, params?: object) => void }>();
  const onEdit = useCallback((v: Vendor) => navigation.navigate('VendorForm', { vendorId: v.id }), [navigation]);
  return (
    <ResourceList<Vendor>
      api={VendorsService}
      noun="vendor"
      searchPlaceholder="Search by name, phone, email or GST no"
      onCreateAllowed={onCreateAllowed}
      renderCard={(item, index, onDelete) => <VendorCard item={item} index={index} onEdit={onEdit} onDelete={onDelete} />}
    />
  );
};

export default memo(VendorsList);
