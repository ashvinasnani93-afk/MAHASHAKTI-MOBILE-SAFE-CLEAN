// ==========================================
// RISK METRIC CARD COMPONENT
// Clean data display card
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';

interface Props {
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  showWarning?: boolean;
}

const RiskMetricCard: React.FC<Props> = React.memo(({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color = colors.textPrimary,
  showWarning = false,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {icon && (
          <Ionicons name={icon as any} size={16} color={colors.textSecondary} />
        )}
        <Text style={styles.title}>{title}</Text>
        {showWarning && (
          <Ionicons name="warning" size={14} color={colors.warning} />
        )}
      </View>
      <Text style={[styles.value, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
});

RiskMetricCard.displayName = 'RiskMetricCard';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
    flex: 1,
    minWidth: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  value: {
    ...typography.h3,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

export default RiskMetricCard;
