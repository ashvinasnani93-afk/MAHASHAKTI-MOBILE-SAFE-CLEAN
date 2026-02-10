// ==========================================
// DRAWDOWN PROGRESS BAR
// Visual indicator for risk levels
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '../../../theme/colors';
import { RiskStatus } from '../types/riskControl.types';

interface Props {
  label: string;
  current: number;
  max: number;
  unit?: string;
  status?: RiskStatus;
  showLimit?: boolean;
}

const getStatusColor = (status: RiskStatus): string => {
  switch (status) {
    case 'SAFE': return colors.success;
    case 'WARNING': return colors.warning;
    case 'LOCKED': return colors.error;
    default: return colors.primary;
  }
};

const DrawdownProgressBar: React.FC<Props> = React.memo(({ 
  label, 
  current, 
  max, 
  unit = '%',
  status = 'SAFE',
  showLimit = true,
}) => {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0;
  const barColor = getStatusColor(status);
  
  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: barColor }]}>
          {current.toFixed(1)}{unit}
          {showLimit && <Text style={styles.limit}> / {max}{unit}</Text>}
        </Text>
      </View>
      <View style={styles.barContainer}>
        <View 
          style={[
            styles.barFill, 
            { 
              width: `${percentage}%`,
              backgroundColor: barColor,
            }
          ]} 
        />
        {/* Warning threshold marker at 60% */}
        <View style={[styles.marker, { left: '60%' }]} />
        {/* Critical threshold marker at 80% */}
        <View style={[styles.marker, styles.markerCritical, { left: '80%' }]} />
      </View>
    </View>
  );
});

DrawdownProgressBar.displayName = 'DrawdownProgressBar';

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  value: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  limit: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  barContainer: {
    height: 8,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  marker: {
    position: 'absolute',
    top: 0,
    width: 2,
    height: '100%',
    backgroundColor: colors.warning,
    opacity: 0.5,
  },
  markerCritical: {
    backgroundColor: colors.error,
  },
});

export default DrawdownProgressBar;
