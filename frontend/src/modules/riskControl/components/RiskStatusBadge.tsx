// ==========================================
// RISK STATUS BADGE
// Main status indicator
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { RiskStatus } from '../types/riskControl.types';

interface Props {
  status: RiskStatus;
  showLabel?: boolean;
}

const STATUS_CONFIG: Record<RiskStatus, {
  emoji: string;
  label: string;
  icon: string;
  color: string;
  bgColor: string;
}> = {
  SAFE: {
    emoji: '🟢',
    label: 'SAFE',
    icon: 'shield-checkmark',
    color: colors.success,
    bgColor: colors.successBg,
  },
  WARNING: {
    emoji: '🟡',
    label: 'WARNING',
    icon: 'warning',
    color: colors.warning,
    bgColor: colors.warningBg,
  },
  LOCKED: {
    emoji: '🔴',
    label: 'LOCKED',
    icon: 'lock-closed',
    color: colors.error,
    bgColor: colors.errorBg,
  },
};

const RiskStatusBadge: React.FC<Props> = React.memo(({ status, showLabel = true }) => {
  const config = STATUS_CONFIG[status];
  
  return (
    <View style={[styles.container, { backgroundColor: config.bgColor }]}>
      <Text style={styles.emoji}>{config.emoji}</Text>
      <Ionicons name={config.icon as any} size={20} color={config.color} />
      {showLabel && (
        <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
      )}
    </View>
  );
});

RiskStatusBadge.displayName = 'RiskStatusBadge';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    ...typography.body,
    fontWeight: '700',
  },
});

export default RiskStatusBadge;
