import React, { ComponentType, memo, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '../../core/theme/colors';
import { useAppThemeContext } from '../../core/theme/useAppTheme';
import useThemedStyles from '../../core/theme/useThemedStyles';
import { IconProps } from '../icons/Icons';
import SurfaceCard from './SurfaceCard';
import { getTint, Tint } from './tint';

interface Props {
  title: string;
  subtitle?: string;
  Icon: ComponentType<IconProps>;
  tint?: Tint;
  /** Right side of the header: a count Pill, a LinkPill button... */
  right?: ReactNode;
  children: ReactNode;
}

/**
 * A SurfaceCard with the standard section header: tinted icon badge, title, subtitle and
 * an optional right-side element. Every dashboard section card uses this.
 */
const SectionCard = ({ title, subtitle, Icon, tint = 'primary', right, children }: Props) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);

  return (
    <SurfaceCard>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: t.bg }]}>
          <Icon color={t.fg} size={19} strokeWidth={2} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </SurfaceCard>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    badge: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { flex: 1, minWidth: 0 },
    title: { fontSize: 15, fontWeight: '800', color: c.text },
    subtitle: { fontSize: 11.5, color: c.textSecondary, marginTop: 1, lineHeight: 15 },
  });

export default memo(SectionCard);
