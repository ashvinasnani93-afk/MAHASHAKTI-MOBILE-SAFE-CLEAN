// ==========================================
// BEHAVIOR ANALYTICS SCREEN
// Trader behavior monitoring dashboard
// ==========================================

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme/colors';
import { useBehaviorAnalyticsStore } from './store/behaviorStore';
import { BehaviorStatus } from './types/behavior.types';

// Render counter
let renderCount = 0;

// Status color mapping
const getStatusColor = (status: BehaviorStatus): string => {
  switch (status) {
    case 'CALM': return colors.success;
    case 'ALERT': return colors.primary;
    case 'WARNING': return colors.warning;
    case 'DANGER': return colors.error;
    default: return colors.textSecondary;
  }
};

const getStatusEmoji = (status: BehaviorStatus): string => {
  switch (status) {
    case 'CALM': return '🟢';
    case 'ALERT': return '🟡';
    case 'WARNING': return '🟠';
    case 'DANGER': return '🔴';
    default: return '❓';
  }
};

const BehaviorAnalyticsScreen: React.FC = () => {
  renderCount++;
  console.log(`[BehaviorAnalytics] Render #${renderCount}`);
  
  const getBehaviorReport = useBehaviorAnalyticsStore((state) => state.getBehaviorReport);
  
  const report = useMemo(() => getBehaviorReport(), [getBehaviorReport]);
  
  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header with Score */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Behavior Analytics</Text>
          <Text style={styles.subtitle}>Trader Discipline Monitor</Text>
        </View>
        <View style={[styles.scoreBadge, { backgroundColor: getStatusColor(report.overallStatus) + '20' }]}>
          <Text style={styles.scoreEmoji}>{getStatusEmoji(report.overallStatus)}</Text>
          <Text style={[styles.scoreValue, { color: getStatusColor(report.overallStatus) }]}>
            {report.disciplineScore.total}
          </Text>
          <Text style={styles.scoreLabel}>/100</Text>
        </View>
      </View>
      
      {/* Discipline Score Breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Discipline Score</Text>
        <View style={styles.scoreGrid}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreItemLabel}>SL Discipline</Text>
            <Text style={styles.scoreItemValue}>{report.disciplineScore.slDiscipline}/25</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreItemLabel}>Overtrade Ctrl</Text>
            <Text style={styles.scoreItemValue}>{report.disciplineScore.overtradingControl}/25</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreItemLabel}>Emotional Ctrl</Text>
            <Text style={styles.scoreItemValue}>{report.disciplineScore.emotionalControl}/25</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreItemLabel}>Risk Mgmt</Text>
            <Text style={styles.scoreItemValue}>{report.disciplineScore.riskManagement}/25</Text>
          </View>
        </View>
      </View>
      
      {/* Revenge Trade Detection */}
      <View style={[styles.metricCard, { borderLeftColor: getStatusColor(report.revengeTrade.riskLevel) }]}>
        <View style={styles.metricHeader}>
          <Ionicons name="flame" size={18} color={getStatusColor(report.revengeTrade.riskLevel)} />
          <Text style={styles.metricTitle}>Revenge Trading</Text>
          <Text style={[styles.metricStatus, { color: getStatusColor(report.revengeTrade.riskLevel) }]}>
            {getStatusEmoji(report.revengeTrade.riskLevel)} {report.revengeTrade.riskLevel}
          </Text>
        </View>
        <View style={styles.metricBody}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Consecutive Losses</Text>
            <Text style={styles.metricValue}>{report.revengeTrade.consecutiveLosses}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Trades After Loss (30m)</Text>
            <Text style={styles.metricValue}>{report.revengeTrade.tradeCountAfterLoss}</Text>
          </View>
          {report.revengeTrade.isRevengeMode && (
            <View style={styles.alertBanner}>
              <Ionicons name="alert-circle" size={14} color={colors.error} />
              <Text style={styles.alertText}>🚨 REVENGE MODE - Stop trading!</Text>
            </View>
          )}
        </View>
      </View>
      
      {/* Overtrading Detection */}
      <View style={[styles.metricCard, { borderLeftColor: getStatusColor(report.overtrading.riskLevel) }]}>
        <View style={styles.metricHeader}>
          <Ionicons name="speedometer" size={18} color={getStatusColor(report.overtrading.riskLevel)} />
          <Text style={styles.metricTitle}>Overtrading</Text>
          <Text style={[styles.metricStatus, { color: getStatusColor(report.overtrading.riskLevel) }]}>
            {getStatusEmoji(report.overtrading.riskLevel)} {report.overtrading.riskLevel}
          </Text>
        </View>
        <View style={styles.metricBody}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Trades Last Hour</Text>
            <Text style={styles.metricValue}>{report.overtrading.tradesLastHour} / 5</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Trades Today</Text>
            <Text style={styles.metricValue}>{report.overtrading.tradesToday} / 10</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Avg Time Between</Text>
            <Text style={styles.metricValue}>{report.overtrading.avgTimeBetweenTrades.toFixed(0)} min</Text>
          </View>
        </View>
      </View>
      
      {/* SL Discipline */}
      <View style={[styles.metricCard, { borderLeftColor: getStatusColor(report.slDiscipline.riskLevel) }]}>
        <View style={styles.metricHeader}>
          <Ionicons name="shield-checkmark" size={18} color={getStatusColor(report.slDiscipline.riskLevel)} />
          <Text style={styles.metricTitle}>SL Discipline</Text>
          <Text style={[styles.metricStatus, { color: getStatusColor(report.slDiscipline.riskLevel) }]}>
            {report.slDiscipline.slDisciplinePercent.toFixed(0)}%
          </Text>
        </View>
        <View style={styles.metricBody}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Total Closed</Text>
            <Text style={styles.metricValue}>{report.slDiscipline.totalClosedTrades}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>SL Honored</Text>
            <Text style={[styles.metricValue, { color: colors.success }]}>{report.slDiscipline.slHonored}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>SL Broken</Text>
            <Text style={[styles.metricValue, { color: colors.error }]}>{report.slDiscipline.slBroken}</Text>
          </View>
        </View>
      </View>
      
      {/* Hold Time Analysis */}
      <View style={[styles.metricCard, { borderLeftColor: getStatusColor(report.holdTime.riskLevel) }]}>
        <View style={styles.metricHeader}>
          <Ionicons name="time" size={18} color={getStatusColor(report.holdTime.riskLevel)} />
          <Text style={styles.metricTitle}>Hold Time</Text>
          <Text style={[styles.metricStatus, { color: getStatusColor(report.holdTime.riskLevel) }]}>
            {getStatusEmoji(report.holdTime.riskLevel)} {report.holdTime.riskLevel}
          </Text>
        </View>
        <View style={styles.metricBody}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Avg Win Hold</Text>
            <Text style={[styles.metricValue, { color: colors.success }]}>
              {report.holdTime.avgHoldTimeWin.toFixed(0)} min
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Avg Loss Hold</Text>
            <Text style={[styles.metricValue, { color: colors.error }]}>
              {report.holdTime.avgHoldTimeLoss.toFixed(0)} min
            </Text>
          </View>
          {report.holdTime.isCuttingWinnersEarly && (
            <View style={[styles.alertBanner, { backgroundColor: colors.warningBg }]}>
              <Text style={[styles.alertText, { color: colors.warning }]}>
                ✂️ Cutting winners too early
              </Text>
            </View>
          )}
          {report.holdTime.isHoldingLosersLong && (
            <View style={[styles.alertBanner, { backgroundColor: colors.errorBg }]}>
              <Text style={[styles.alertText, { color: colors.error }]}>
                ⏳ Holding losers too long
              </Text>
            </View>
          )}
        </View>
      </View>
      
      {/* Consecutive Loss Monitor */}
      <View style={[styles.metricCard, { borderLeftColor: getStatusColor(report.consecutiveLoss.riskLevel) }]}>
        <View style={styles.metricHeader}>
          <Ionicons name="trending-down" size={18} color={getStatusColor(report.consecutiveLoss.riskLevel)} />
          <Text style={styles.metricTitle}>Loss Streak</Text>
          <Text style={[styles.metricStatus, { color: getStatusColor(report.consecutiveLoss.riskLevel) }]}>
            {report.consecutiveLoss.currentStreak} current
          </Text>
        </View>
        <View style={styles.metricBody}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Current Streak</Text>
            <Text style={styles.metricValue}>{report.consecutiveLoss.currentStreak}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Max Streak</Text>
            <Text style={styles.metricValue}>{report.consecutiveLoss.maxStreak}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Streak P&L</Text>
            <Text style={[styles.metricValue, { color: report.consecutiveLoss.streakPnL >= 0 ? colors.success : colors.error }]}>
              {report.consecutiveLoss.streakPnL >= 0 ? '+' : ''}₹{report.consecutiveLoss.streakPnL.toFixed(0)}
            </Text>
          </View>
        </View>
      </View>
      
      {/* Recommendations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recommendations</Text>
        <View style={styles.recommendationsCard}>
          {report.recommendations.map((rec, idx) => (
            <Text key={idx} style={styles.recommendation}>{rec}</Text>
          ))}
        </View>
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
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 12,
  },
  scoreEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  scoreValue: {
    ...typography.h2,
    fontWeight: '700',
  },
  scoreLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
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
  scoreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
  },
  scoreItem: {
    width: '50%',
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  scoreItemLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  scoreItemValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  metricCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderLeftWidth: 4,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  metricTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  metricStatus: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  metricBody: {
    padding: spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  metricLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  metricValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    padding: spacing.sm,
    borderRadius: 6,
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  alertText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
  },
  recommendationsCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
  },
  recommendation: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
});

export default BehaviorAnalyticsScreen;
