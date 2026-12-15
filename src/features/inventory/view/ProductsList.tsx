import React, { memo, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';

import { Product } from '../model/products.types';
import { ProductsService } from '../service/productsService';
import ProductCard from './components/ProductCard';
import ResourceList from './components/ResourceList';

/** Product Management list: the shared ResourceList with the product card. */
const ProductsList = ({ onCreateAllowed }: { onCreateAllowed?: (allowed: boolean) => void }) => {
  const navigation = useNavigation<{ navigate: (route: string, params?: object) => void }>();
  const onEdit = useCallback((p: Product) => navigation.navigate('ProductForm', { productId: p.id }), [navigation]);
  return (
    <ResourceList<Product>
      api={ProductsService}
      noun="product"
      searchPlaceholder="Search by code, product or vendor"
      onCreateAllowed={onCreateAllowed}
      renderCard={(item, index, onDelete) => <ProductCard item={item} index={index} onEdit={onEdit} onDelete={onDelete} />}
    />
  );
};

export default memo(ProductsList);
