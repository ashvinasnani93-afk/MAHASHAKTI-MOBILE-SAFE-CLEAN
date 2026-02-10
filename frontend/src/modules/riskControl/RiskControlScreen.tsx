// ==========================================
// RISK CONTROL SCREEN
// Portfolio-level discipline system
// ==========================================

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme/colors';
import { useRiskControlStore } from './store/riskControlStore';
import RiskStatusBadge from './components/RiskStatusBadge';
import RiskMetricCard from './components/RiskMetricCard';
import DrawdownProgressBar from './components/DrawdownProgressBar';
import RiskAlertsList from './components/RiskAlertsList';
import { useShallow } from 'zustand/shallow';

// Render counter
let renderCount = 0;

const formatCurrency = (value: number): string => {
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${(value / 1000).toFixed(1)}K`;
  }
  return `₹${value.toFixed(0)}`;
};

const RiskControlScreen: React.FC = () => {
  renderCount++;
  console.log(`[RiskControl] Render #${renderCount}`);
  
  // Get computed functions from store
  const { getRiskReport, settings } = useRiskControlStore(
    useShallow((state) => ({
      getRiskReport: state.getRiskReport,
      settings: state.settings,
    }))
  );
  
  // Compute risk report
  const report = useMemo(() => getRiskReport(), [getRiskReport]);
  
  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header with Overall Status */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Risk Control</Text>
          <Text style={styles.subtitle}>Portfolio Discipline</Text>
        </View>
        <RiskStatusBadge status={report.overallStatus} />
      </View>
      
      {/* Lock Banner (if locked) */}
      {report.daily.isLocked && (
        <View style={styles.lockBanner}>
          <Ionicons name="lock-closed" size={20} color={colors.error} />
          <View style={styles.lockContent}>
            <Text style={styles.lockTitle}>🔴 Trading Locked (Simulation)</Text>
            <Text style={styles.lockReason}>{report.daily.lockReason}</Text>
          </View>
        </View>
      )}
      
      {/* Portfolio Risk Snapshot */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Portfolio Snapshot</Text>
        <View style={styles.metricsRow}>
          <RiskMetricCard
            title="Total Capital"
            value={formatCurrency(report.portfolio.totalCapital)}
            icon="wallet"
          />
          <RiskMetricCard
            title="Used Capital"
            value={formatCurrency(report.portfolio.usedCapital)}
            subtitle={`${report.portfolio.usedCapitalPercent.toFixed(0)}%`}
            icon="trending-up"
            color={report.portfolio.riskStatus === 'SAFE' ? colors.success : 
                   report.portfolio.riskStatus === 'WARNING' ? colors.warning : colors.error}
          />
        </View>
        <View style={styles.metricsRow}>
          <RiskMetricCard
            title="Free Capital"
            value={formatCurrency(report.portfolio.freeCapital)}
            icon="cash"
            color={colors.success}
          />
          <RiskMetricCard
            title="Open Positions"
            value={report.portfolio.openPositions.toString()}
            subtitle={`Max Risk: ${settings.maxRiskPerTradePercent}%`}
            icon="layers"
          />
        </View>
        
        {/* Capital Usage Bar */}
        <View style={styles.progressSection}>
          <DrawdownProgressBar
            label="Capital Usage"
            current={report.portfolio.usedCapitalPercent}
            max={settings.maxCapitalUsagePercent}
            status={report.portfolio.riskStatus}
          />
        </View>
      </View>
      
      {/* Exposure Analysis */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Exposure Analysis</Text>
        <View style={styles.exposureGrid}>
          <View style={styles.exposureItem}>
            <Text style={styles.exposureLabel}>Total</Text>
            <Text style={styles.exposureValue}>
              {report.exposure.totalExposurePercent.toFixed(1)}%
            </Text>
          </View>
          <View style={styles.exposureItem}>
            <Text style={styles.exposureLabel}>Stocks</Text>
            <Text style={[styles.exposureValue, { color: colors.primary }]}>
              {report.exposure.stockExposurePercent.toFixed(1)}%
            </Text>
          </View>
          <View style={styles.exposureItem}>
            <Text style={styles.exposureLabel}>Options</Text>
            <Text style={[styles.exposureValue, { color: colors.warning }]}>
              {report.exposure.optionExposurePercent.toFixed(1)}%
            </Text>
          </View>
          <View style={styles.exposureItem}>
            <Text style={styles.exposureLabel}>Commodity</Text>
            <Text style={[styles.exposureValue, { color: colors.success }]}>
              {report.exposure.commodityExposurePercent.toFixed(1)}%
            </Text>
          </View>
        </View>
      </View>
      
      {/* Daily Discipline Metrics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Daily Discipline</Text>
        <View style={styles.metricsRow}>
          <RiskMetricCard
            title="Today's P&L"
            value={`${report.daily.todayTotalPnL >= 0 ? '+' : ''}${formatCurrency(report.daily.todayTotalPnL)}`}
            icon="today"
            color={report.daily.todayTotalPnL >= 0 ? colors.success : colors.error}
          />
          <RiskMetricCard
            title="Daily Drawdown"
            value={`${report.daily.dailyDrawdownPercent.toFixed(1)}%`}
            subtitle={`Max: -${settings.maxDailyLossPercent}%`}
            icon="trending-down"
            color={report.daily.dailyDrawdownPercent <= -settings.maxDailyLossPercent ? colors.error : colors.textPrimary}
            showWarning={Math.abs(report.daily.dailyDrawdownPercent) > settings.maxDailyLossPercent * 0.7}
          />
        </View>
        
        {/* Daily Loss Progress */}
        <View style={styles.progressSection}>
          <DrawdownProgressBar
            label="Daily Loss Limit"
            current={Math.abs(report.daily.dailyDrawdownPercent)}
            max={settings.maxDailyLossPercent}
            status={report.daily.isLocked ? 'LOCKED' : 
                    Math.abs(report.daily.dailyDrawdownPercent) > settings.maxDailyLossPercent * 0.7 ? 'WARNING' : 'SAFE'}
          />
        </View>
      </View>
      
      {/* Overtrade Monitor */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Overtrade Monitor</Text>
        <View style={[styles.overtradeCard, report.daily.isOvertrading && styles.overtradeWarning]}>
          <View style={styles.overtradeRow}>
            <View style={styles.overtradeItem}>
              <Text style={styles.overtradeLabel}>Last Hour</Text>
              <Text style={[
                styles.overtradeValue,
                report.daily.tradesLastHour >= settings.overtradeHourlyLimit && { color: colors.error }
              ]}>
                {report.daily.tradesLastHour} / {settings.overtradeHourlyLimit}
              </Text>
            </View>
            <View style={styles.overtradeItem}>
              <Text style={styles.overtradeLabel}>Today</Text>
              <Text style={[
                styles.overtradeValue,
                report.daily.tradesToday >= settings.overtradeDailyLimit && { color: colors.error }
              ]}>
                {report.daily.tradesToday} / {settings.overtradeDailyLimit}
              </Text>
            </View>
          </View>
          {report.daily.isOvertrading && (
            <View style={styles.overtradeAlert}>
              <Ionicons name="warning" size={14} color={colors.warning} />
              <Text style={styles.overtradeAlertText}>⚠ Overtrading Warning - Slow down!</Text>
            </View>
          )}
        </View>
      </View>
      
      {/* Risk Alerts Panel */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Risk Alerts</Text>
        <RiskAlertsList alerts={report.alerts} />
      </View>
      
      {/* Bottom padding */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  lockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  lockContent: {
    flex: 1,
  },
  lockTitle: {
    ...typography.body,
    color: colors.error,
    fontWeight: '700',
  },
  lockReason: {
    ...typography.caption,
    color: colors.error,
    marginTop: 2,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  progressSection: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  exposureGrid: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
  },
  exposureItem: {
    flex: 1,
    alignItems: 'center',
  },
  exposureLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  exposureValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  overtradeCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
  },
  overtradeWarning: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  overtradeRow: {
    flexDirection: 'row',
  },
  overtradeItem: {
    flex: 1,
    alignItems: 'center',
  },
  overtradeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  overtradeValue: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  overtradeAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.warning,
    gap: spacing.xs,
  },
  overtradeAlertText: {
    ...typography.bodySmall,
    color: colors.warning,
    fontWeight: '600',
  },
});

export default RiskControlScreen;
