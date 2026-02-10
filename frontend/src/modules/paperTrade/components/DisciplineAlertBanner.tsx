// ==========================================
// DISCIPLINE ALERT BANNER
// Shows critical warnings at top of screen
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { DisciplineAlert } from '../types/paperTrade.types';

interface Props {
  alerts: DisciplineAlert[];
}

const DisciplineAlertBanner: React.FC<Props> = React.memo(({ alerts }) => {
  if (alerts.length === 0) return null;
  
  // Separate critical and warning alerts
  const criticalAlerts = alerts.filter(a => a.severity === 'CRITICAL');
  const warningAlerts = alerts.filter(a => a.severity === 'WARNING');
  
  return (
    <View style={styles.container}>
      {/* Critical Alerts (Red) */}
      {criticalAlerts.length > 0 && (
        <View style={styles.criticalSection}>
          <View style={styles.headerRow}>
            <Ionicons name="alert-circle" size={16} color={colors.error} />
            <Text style={styles.criticalTitle}>
              {criticalAlerts.length} CRITICAL {criticalAlerts.length === 1 ? 'ALERT' : 'ALERTS'}
            </Text>
          </View>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.alertsScroll}
          >
            {criticalAlerts.map((alert, idx) => (
              <View key={idx} style={styles.alertChip}>
                <Text style={styles.alertChipText}>{alert.message}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
      
      {/* Warning Alerts (Yellow) */}
      {warningAlerts.length > 0 && (
        <View style={styles.warningSection}>
          <View style={styles.headerRow}>
            <Ionicons name="warning" size={14} color={colors.warning} />
            <Text style={styles.warningTitle}>
              {warningAlerts.length} {warningAlerts.length === 1 ? 'Warning' : 'Warnings'}
            </Text>
          </View>
          {warningAlerts.map((alert, idx) => (
            <Text key={idx} style={styles.warningText}>
              • {alert.message}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
});

DisciplineAlertBanner.displayName = 'DisciplineAlertBanner';

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  criticalSection: {
    backgroundColor: colors.errorBg,
    borderRadius: 8,
    padding: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    marginBottom: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  criticalTitle: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '700',
  },
  alertsScroll: {
    gap: spacing.xs,
  },
  alertChip: {
    backgroundColor: 'rgba(255,59,48,0.2)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  alertChipText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
  },
  warningSection: {
    backgroundColor: colors.warningBg,
    borderRadius: 8,
    padding: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  warningTitle: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '700',
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    marginTop: 2,
  },
});

export default DisciplineAlertBanner;
