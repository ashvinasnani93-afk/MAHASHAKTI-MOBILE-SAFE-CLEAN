// ==========================================
// RISK ALERTS LIST
// Shows all active risk alerts
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { RiskAlert } from '../types/riskControl.types';

interface Props {
  alerts: RiskAlert[];
}

const RiskAlertsList: React.FC<Props> = React.memo(({ alerts }) => {
  if (alerts.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-circle" size={24} color={colors.success} />
        <Text style={styles.emptyText}>No risk alerts - All clear!</Text>
      </View>
    );
  }
  
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL');
  const warningAlerts = alerts.filter((a) => a.severity === 'WARNING');
  
  return (
    <View style={styles.container}>
      {/* Critical Alerts */}
      {criticalAlerts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="alert-circle" size={16} color={colors.error} />
            <Text style={styles.criticalTitle}>CRITICAL ({criticalAlerts.length})</Text>
          </View>
          {criticalAlerts.map((alert, idx) => (
            <View key={idx} style={styles.alertItem}>
              <Text style={styles.criticalText}>• {alert.message}</Text>
            </View>
          ))}
        </View>
      )}
      
      {/* Warning Alerts */}
      {warningAlerts.length > 0 && (
        <View style={[styles.section, styles.warningSection]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="warning" size={16} color={colors.warning} />
            <Text style={styles.warningTitle}>WARNINGS ({warningAlerts.length})</Text>
          </View>
          {warningAlerts.map((alert, idx) => (
            <View key={idx} style={styles.alertItem}>
              <Text style={styles.warningText}>• {alert.message}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
});

RiskAlertsList.displayName = 'RiskAlertsList';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  emptyContainer: {
    backgroundColor: colors.successBg,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.success,
    fontWeight: '600',
  },
  section: {
    backgroundColor: colors.errorBg,
    padding: spacing.md,
  },
  warningSection: {
    backgroundColor: colors.warningBg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  criticalTitle: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '700',
  },
  warningTitle: {
    ...typography.bodySmall,
    color: colors.warning,
    fontWeight: '700',
  },
  alertItem: {
    paddingVertical: 2,
  },
  criticalText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  warningText: {
    ...typography.bodySmall,
    color: colors.warning,
  },
});

export default RiskAlertsList;
