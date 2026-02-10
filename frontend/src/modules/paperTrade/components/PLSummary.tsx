// ==========================================
// P&L SUMMARY COMPONENT v1
// Capital-focused discipline dashboard
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { TradeSummary } from '../types/paperTrade.types';

interface Props {
  summary: TradeSummary;
}

const formatCurrency = (value: number): string => {
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }
  return `₹${value.toFixed(0)}`;
};

const PLSummary: React.FC<Props> = React.memo(({ summary }) => {
  const totalPnLColor = summary.totalPnL >= 0 ? colors.success : colors.error;
  const winRateColor = summary.winRate >= 50 ? colors.success : summary.winRate >= 30 ? colors.warning : colors.error;
  const capitalUtilization = (summary.usedCapital / summary.totalCapital) * 100;
  const utilizationColor = capitalUtilization > 80 ? colors.error : capitalUtilization > 60 ? colors.warning : colors.success;

  return (
    <View style={styles.container}>
      {/* Capital Warning Banner */}
      {summary.capitalExceeded && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={16} color={colors.error} />
          <Text style={styles.warningText}>⚠ Capital limit exceeded!</Text>
        </View>
      )}
      
      {/* Capital Section */}
      <View style={styles.capitalSection}>
        <Text style={styles.sectionTitle}>Capital</Text>
        <View style={styles.capitalRow}>
          <View style={styles.capitalItem}>
            <Text style={styles.capitalLabel}>Total</Text>
            <Text style={styles.capitalValue}>{formatCurrency(summary.totalCapital)}</Text>
          </View>
          <View style={styles.capitalDivider} />
          <View style={styles.capitalItem}>
            <Text style={styles.capitalLabel}>Used</Text>
            <Text style={[styles.capitalValue, { color: utilizationColor }]}>
              {formatCurrency(summary.usedCapital)}
            </Text>
          </View>
          <View style={styles.capitalDivider} />
          <View style={styles.capitalItem}>
            <Text style={styles.capitalLabel}>Free</Text>
            <Text style={[styles.capitalValue, { color: colors.success }]}>
              {formatCurrency(summary.freeCapital)}
            </Text>
          </View>
        </View>
        {/* Capital utilization bar */}
        <View style={styles.utilizationContainer}>
          <View style={styles.utilizationBar}>
            <View 
              style={[
                styles.utilizationFill, 
                { 
                  width: `${Math.min(capitalUtilization, 100)}%`,
                  backgroundColor: utilizationColor,
                }
              ]} 
            />
          </View>
          <Text style={[styles.utilizationText, { color: utilizationColor }]}>
            {capitalUtilization.toFixed(0)}% used
          </Text>
        </View>
      </View>

      {/* P&L Section */}
      <View style={styles.pnlSection}>
        <View style={styles.pnlRow}>
          <View style={styles.pnlItem}>
            <Text style={styles.pnlLabel}>Realized P&L</Text>
            <Text style={[styles.pnlValue, { color: summary.realizedPnL >= 0 ? colors.success : colors.error }]}>
              {summary.realizedPnL >= 0 ? '+' : ''}{formatCurrency(summary.realizedPnL)}
            </Text>
          </View>
          <View style={styles.pnlItem}>
            <Text style={styles.pnlLabel}>Unrealized P&L</Text>
            <Text style={[styles.pnlValue, { color: summary.unrealizedPnL >= 0 ? colors.success : colors.error }]}>
              {summary.unrealizedPnL >= 0 ? '+' : ''}{formatCurrency(summary.unrealizedPnL)}
            </Text>
          </View>
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsSection}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Win Rate</Text>
          <Text style={[styles.statValue, { color: winRateColor }]}>
            {summary.winRate.toFixed(0)}%
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Avg Risk/Trade</Text>
          <Text style={styles.statValue}>
            {summary.avgRiskPerTrade.toFixed(1)}%
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Open</Text>
          <Text style={styles.statValue}>{summary.openPositions}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>W / L</Text>
          <Text style={styles.statValue}>
            <Text style={{ color: colors.success }}>{summary.winningTrades}</Text>
            <Text style={{ color: colors.textSecondary }}> / </Text>
            <Text style={{ color: colors.error }}>{summary.losingTrades}</Text>
          </Text>
        </View>
      </View>
    </View>
  );
});

PLSummary.displayName = 'PLSummary';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.errorBg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  warningText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '700',
  },
  capitalSection: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  capitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  capitalItem: {
    flex: 1,
    alignItems: 'center',
  },
  capitalDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  capitalLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  capitalValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  utilizationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  utilizationBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  utilizationFill: {
    height: '100%',
    borderRadius: 3,
  },
  utilizationText: {
    ...typography.caption,
    fontWeight: '600',
    minWidth: 55,
    textAlign: 'right',
  },
  pnlSection: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pnlRow: {
    flexDirection: 'row',
  },
  pnlItem: {
    flex: 1,
    alignItems: 'center',
  },
  pnlLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  pnlValue: {
    ...typography.h3,
    fontWeight: '700',
  },
  statsSection: {
    flexDirection: 'row',
    padding: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
    fontSize: 10,
  },
  statValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
});

export default PLSummary;
