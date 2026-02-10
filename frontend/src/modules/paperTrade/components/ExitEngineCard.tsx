// ==========================================
// EXIT ENGINE CARD COMPONENT
// Shows Exit Engine status for each position
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { PaperTrade, ExitEngineStatus } from '../types/paperTrade.types';

interface Props {
  trade: PaperTrade;
}

// Status to display config
const STATUS_CONFIG: Record<ExitEngineStatus, {
  label: string;
  icon: string;
  color: string;
  bgColor: string;
}> = {
  SAFE: {
    label: '🟢 SAFE',
    icon: 'shield-checkmark',
    color: colors.success,
    bgColor: colors.successBg,
  },
  TRAIL_ACTIVE: {
    label: '🟡 TRAIL ACTIVE',
    icon: 'trending-up',
    color: colors.warning,
    bgColor: colors.warningBg,
  },
  EXIT_SIGNAL: {
    label: '🔴 EXIT SIGNAL',
    icon: 'alert-circle',
    color: colors.error,
    bgColor: colors.errorBg,
  },
  T1_HIT: {
    label: '🏆 T1 HIT',
    icon: 'trophy',
    color: colors.success,
    bgColor: colors.successBg,
  },
  SL_HIT: {
    label: '⛔ SL HIT',
    icon: 'close-circle',
    color: colors.error,
    bgColor: colors.errorBg,
  },
};

const formatPrice = (price: number): string => {
  return price >= 1000 ? price.toFixed(0) : price.toFixed(2);
};

const ExitEngineCard: React.FC<Props> = React.memo(({ trade }) => {
  const config = STATUS_CONFIG[trade.exitEngineStatus];
  
  return (
    <View style={styles.container}>
      {/* Status Badge */}
      <View style={[styles.statusBadge, { backgroundColor: config.bgColor }]}>
        <Ionicons name={config.icon as any} size={14} color={config.color} />
        <Text style={[styles.statusLabel, { color: config.color }]}>
          {config.label}
        </Text>
      </View>
      
      {/* Exit Engine Grid */}
      <View style={styles.grid}>
        {/* SL */}
        <View style={styles.gridItem}>
          <Text style={styles.gridLabel}>SL</Text>
          <Text style={[styles.gridValue, { color: colors.error }]}>
            ₹{formatPrice(trade.computedSL)}
          </Text>
          {trade.slHit && (
            <View style={styles.hitBadge}>
              <Text style={styles.hitText}>HIT</Text>
            </View>
          )}
        </View>
        
        {/* T1 */}
        <View style={styles.gridItem}>
          <Text style={styles.gridLabel}>T1</Text>
          <Text style={[styles.gridValue, { color: colors.success }]}>
            ₹{formatPrice(trade.computedT1)}
          </Text>
          {trade.t1Hit && (
            <View style={[styles.hitBadge, { backgroundColor: colors.successBg }]}>
              <Text style={[styles.hitText, { color: colors.success }]}>HIT</Text>
            </View>
          )}
        </View>
        
        {/* T2 */}
        <View style={styles.gridItem}>
          <Text style={styles.gridLabel}>T2</Text>
          <Text style={[styles.gridValue, { color: colors.success }]}>
            ₹{formatPrice(trade.computedT2)}
          </Text>
        </View>
        
        {/* RR Ratio */}
        <View style={styles.gridItem}>
          <Text style={styles.gridLabel}>RR</Text>
          <Text style={styles.gridValue}>
            1:{trade.rrRatio.toFixed(1)}
          </Text>
        </View>
      </View>
      
      {/* Momentum Warning */}
      {trade.momentumWarning && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={12} color={colors.warning} />
          <Text style={styles.warningText}>Losing momentum - Watch closely</Text>
        </View>
      )}
    </View>
  );
}, (prev, next) => {
  return (
    prev.trade.exitEngineStatus === next.trade.exitEngineStatus &&
    prev.trade.t1Hit === next.trade.t1Hit &&
    prev.trade.slHit === next.trade.slHit &&
    prev.trade.momentumWarning === next.trade.momentumWarning
  );
});

ExitEngineCard.displayName = 'ExitEngineCard';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 8,
    padding: spacing.sm,
    marginTop: spacing.xs,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
    marginBottom: spacing.sm,
  },
  statusLabel: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridItem: {
    alignItems: 'center',
    flex: 1,
  },
  gridLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
    marginBottom: 2,
  },
  gridValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  hitBadge: {
    backgroundColor: colors.errorBg,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    marginTop: 2,
  },
  hitText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '700',
    fontSize: 8,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: spacing.sm,
    gap: 4,
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    fontSize: 10,
  },
});

export default ExitEngineCard;
