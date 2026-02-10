// ==========================================
// EXIT ENGINE SECTION COMPONENT
// Displays position status and exit signals
// ==========================================

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme/colors';
import { PositionStatus, ExitStatus, DisciplineAlert } from '../../types/exit.types';

interface Props {
  position: PositionStatus | null;
  alerts: DisciplineAlert[];
  onRefresh?: () => void;
}

const getStatusColor = (status: ExitStatus): string => {
  switch (status) {
    case 'SAFE':
      return colors.exitSafe;
    case 'TRAIL':
      return colors.exitTrail;
    case 'EXIT_NOW':
    case 'SL_HIT':
      return colors.exitNow;
    case 'TARGET_HIT':
      return colors.success;
    default:
      return colors.textSecondary;
  }
};

const getStatusIcon = (status: ExitStatus): string => {
  switch (status) {
    case 'SAFE':
      return 'checkmark-circle';
    case 'TRAIL':
      return 'trending-up';
    case 'EXIT_NOW':
      return 'alert-circle';
    case 'SL_HIT':
      return 'close-circle';
    case 'TARGET_HIT':
      return 'trophy';
    default:
      return 'help-circle';
  }
};

const getStatusLabel = (status: ExitStatus): string => {
  switch (status) {
    case 'SAFE':
      return '🟢 Safe';
    case 'TRAIL':
      return '🟡 Trail';
    case 'EXIT_NOW':
      return '🔴 Exit Now';
    case 'SL_HIT':
      return '🔴 SL Hit';
    case 'TARGET_HIT':
      return '🏆 Target Hit';
    default:
      return 'Unknown';
  }
};

const ExitEngineSection: React.FC<Props> = ({ position, alerts, onRefresh }) => {
  // Memoized P&L color
  const pnlColor = useMemo(() => {
    if (!position) return colors.textSecondary;
    return position.pnl >= 0 ? colors.success : colors.error;
  }, [position]);

  // No active position
  if (!position) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Exit Engine</Text>
          <View style={styles.noPositionBadge}>
            <Text style={styles.noPositionText}>No Active Position</Text>
          </View>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="hourglass-outline" size={32} color={colors.textSecondary} />
          <Text style={styles.emptyText}>Enter a trade to activate exit monitoring</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header with Status */}
      <View style={styles.header}>
        <Text style={styles.title}>Exit Engine</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Live Status Badge */}
      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(position.exitStatus) }]}>
        <Ionicons 
          name={getStatusIcon(position.exitStatus) as any} 
          size={20} 
          color={colors.textPrimary} 
        />
        <Text style={styles.statusText}>{getStatusLabel(position.exitStatus)}</Text>
        <Text style={styles.statusMessage}>{position.statusMessage}</Text>
      </View>

      {/* Position Details */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Entry Price</Text>
          <Text style={styles.detailValue}>₹{position.entryPrice.toFixed(2)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Current LTP</Text>
          <Text style={[styles.detailValue, { color: pnlColor }]}>
            ₹{position.currentLTP.toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Stop Loss</Text>
          <Text style={[styles.detailValue, { color: colors.error }]}>
            ₹{position.stopLoss.toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Target 1</Text>
          <Text style={[styles.detailValue, { color: colors.success }]}>
            ₹{position.target1.toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Target 2</Text>
          <Text style={[styles.detailValue, { color: colors.success }]}>
            ₹{position.target2.toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>RR Ratio</Text>
          <Text style={styles.detailValue}>{position.rrRatio.toFixed(1)}R</Text>
        </View>
      </View>

      {/* P&L Section */}
      <View style={styles.pnlSection}>
        <Text style={styles.pnlLabel}>P&L</Text>
        <View style={styles.pnlValues}>
          <Text style={[styles.pnlAmount, { color: pnlColor }]}>
            {position.pnl >= 0 ? '+' : ''}₹{position.pnl.toFixed(2)}
          </Text>
          <Text style={[styles.pnlPercent, { color: pnlColor }]}>
            ({position.pnlPercent >= 0 ? '+' : ''}{position.pnlPercent.toFixed(2)}%)
          </Text>
        </View>
      </View>

      {/* Trailing SL if active */}
      {position.trailingSL && position.exitStatus === 'TRAIL' && (
        <View style={styles.trailSection}>
          <Ionicons name="trending-up" size={16} color={colors.warning} />
          <Text style={styles.trailText}>
            Trailing SL Active: ₹{position.trailingSL.toFixed(2)}
          </Text>
        </View>
      )}

      {/* Discipline Alerts */}
      {alerts.length > 0 && (
        <View style={styles.alertsSection}>
          <Text style={styles.alertsTitle}>⚠️ Discipline Reminder</Text>
          {alerts.map((alert, index) => (
            <View 
              key={index} 
              style={[
                styles.alertItem,
                alert.severity === 'CRITICAL' && styles.alertCritical
              ]}
            >
              <Ionicons 
                name="warning" 
                size={14} 
                color={alert.severity === 'CRITICAL' ? colors.error : colors.warning} 
              />
              <Text style={[
                styles.alertMessage,
                alert.severity === 'CRITICAL' && styles.alertMessageCritical
              ]}>
                {alert.message}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  refreshButton: {
    padding: spacing.xs,
  },
  noPositionBadge: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  noPositionText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  statusText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  statusMessage: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
  },
  detailItem: {
    width: '33.33%',
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  pnlSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  pnlLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  pnlValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pnlAmount: {
    ...typography.h3,
    fontWeight: '700',
  },
  pnlPercent: {
    ...typography.body,
    fontWeight: '600',
  },
  trailSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  trailText: {
    ...typography.bodySmall,
    color: colors.warning,
    fontWeight: '600',
  },
  alertsSection: {
    backgroundColor: colors.errorBg,
    padding: spacing.md,
    borderRadius: 8,
    marginTop: spacing.sm,
  },
  alertsTitle: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  alertCritical: {
    backgroundColor: colors.errorBg,
    paddingHorizontal: spacing.sm,
    borderRadius: 4,
  },
  alertMessage: {
    ...typography.caption,
    color: colors.warning,
    flex: 1,
  },
  alertMessageCritical: {
    color: colors.error,
    fontWeight: '600',
  },
});

export default ExitEngineSection;
