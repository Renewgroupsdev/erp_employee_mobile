import React, { memo } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { useAppThemeContext } from '../../../../core/theme/useAppTheme';
import useThemedStyles from '../../../../core/theme/useThemedStyles';
import { EditIcon } from '../../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../../shared/ui/tint';
import { TrashIcon } from '../../../leads/view/components/leadIcons';
import { Product, rupees } from '../../model/products.types';
import { makeCardStyles } from './cardStyles';

const AVATARS: Tint[] = ['blue', 'green', 'orange', 'purple', 'pink', 'primary'];

const ProductCard = memo(({ item, index, onEdit, onDelete }: { item: Product; index: number; onEdit: (p: Product) => void; onDelete: (p: Product) => void }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeCardStyles);
  const active = item.status === 'active';
  const status = getTint(colors, active ? 'green' : 'orange');
  const av = getTint(colors, AVATARS[index % AVATARS.length]);
  return (
    <View style={[styles.card, cardShadow(colors, isDark, false)]}>
      <View style={[styles.strip, { backgroundColor: status.fg }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.thumbFallback, { backgroundColor: av.bg }]}>
              <Text style={[styles.thumbText, { color: av.fg }]}>{item.name.trim().charAt(0).toUpperCase() || '?'}</Text>
            </View>
          )}
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {item.code}
              {item.hsn ? ` · HSN ${item.hsn}` : ''}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>{item.vendor || '-'}{item.type ? ` · ${item.type}` : ''}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: status.bg }]}>
            <View style={[styles.dot, { backgroundColor: status.fg }]} />
            <Text style={[styles.pillText, { color: status.fg }]}>{active ? 'Active' : 'Inactive'}</Text>
          </View>
        </View>

        <View style={styles.facts}>
          <View style={styles.flex}><Text style={styles.factLabel}>Purchase</Text><Text style={styles.factValue}>{rupees(item.purchasePrice)}</Text></View>
          <View style={styles.flex}><Text style={styles.factLabel}>Margin</Text><Text style={styles.factValue}>{item.marginPct}%</Text></View>
          <View style={styles.flex}><Text style={styles.factLabel}>Selling</Text><Text style={styles.factValue}>{rupees(item.sellingPrice)}</Text></View>
        </View>

        <View style={styles.footer}>
          <View style={styles.flex}>
            <Text style={styles.factLabel}>Total incl. GST {item.gstRate}%</Text>
            <Text style={styles.total}>{rupees(item.totalAmount)}</Text>
          </View>
          {item.canEdit ? (
            <Pressable onPress={() => onEdit(item)} accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} style={[styles.action, { backgroundColor: colors.primarySoft }]}>
              <EditIcon color={colors.primarySoftText} size={16} />
            </Pressable>
          ) : null}
          {item.canDelete ? (
            <Pressable onPress={() => onDelete(item)} accessibilityRole="button" accessibilityLabel={`Delete ${item.name}`} style={[styles.action, { backgroundColor: colors.errorBackground }]}>
              <TrashIcon color={colors.error} size={16} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
});

export default ProductCard;
