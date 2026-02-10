// ==========================================
// POSITION CARD COMPONENT v2
// Exit Engine Integration
// Risk-colored position display
// ==========================================

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { PaperTrade, RiskLevel, ExitEngineStatus } from '../types/paperTrade.types';
import ExitEngineCard from './ExitEngineCard';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  trade: PaperTrade;
  onPartialExit: (trade: PaperTrade) => void;
  onFullExit: (trade: PaperTrade) => void;
}

// Risk level to color mapping
const getRiskColor = (level: RiskLevel): string => {
  switch (level) {
    case 'GREEN': return colors.success;
    case 'YELLOW': return colors.warning;
    case 'RED': return colors.error;
    default: return colors.textSecondary;
  }
};

const getRiskBgColor = (level: RiskLevel): string => {
  switch (level) {
    case 'GREEN': return colors.successBg;
    case 'YELLOW': return colors.warningBg;
    case 'RED': return colors.errorBg;
    default: return colors.surfaceElevated;
  }
};

// Exit Engine Status Badge
const getExitStatusBadge = (status: ExitEngineStatus): { emoji: string; text: string } => {
  switch (status) {
    case 'SAFE': return { emoji: '🟢', text: 'SAFE' };
    case 'TRAIL_ACTIVE': return { emoji: '🟡', text: 'TRAIL' };
    case 'EXIT_SIGNAL': return { emoji: '🔴', text: 'EXIT' };
    case 'T1_HIT': return { emoji: '🏆', text: 'T1 HIT' };
    case 'SL_HIT': return { emoji: '⛔', text: 'SL HIT' };
    default: return { emoji: '❓', text: 'UNKNOWN' };
  }
};

const formatPrice = (price: number): string => {
  return price >= 10000 ? price.toFixed(0) : price.toFixed(2);
};

const PositionCard: React.FC<Props> = React.memo(({ trade, onPartialExit, onFullExit }) => {
  const [showExitEngine, setShowExitEngine] = useState(true);
  
  const riskColor = getRiskColor(trade.riskLevel);
  const riskBgColor = getRiskBgColor(trade.riskLevel);
  const directionColor = trade.direction === 'BUY' ? colors.success : colors.error;
  const isOpen = trade.status !== 'CLOSED';
  const exitBadge = getExitStatusBadge(trade.exitEngineStatus);

  const getSymbolDisplay = () => {
    if (trade.tradeType === 'OPTION' && trade.strike) {
      return `${trade.symbol} ${trade.strike} ${trade.optionType}`;
    }
    return trade.symbol;
  };
  
  const toggleExitEngine = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowExitEngine(!showExitEngine);
  };

  return (
    <View style={[
      styles.container, 
      { borderLeftColor: riskColor },
      !isOpen && styles.closedContainer
    ]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.symbolSection}>
          <Text style={styles.symbol}>{getSymbolDisplay()}</Text>
          <View style={[styles.directionBadge, { backgroundColor: directionColor }]}>
            <Text style={styles.directionText}>{trade.direction}</Text>
          </View>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{trade.tradeType}</Text>
          </View>
        </View>
        {/* Exit Engine Status Badge */}
        <TouchableOpacity 
          style={[styles.exitStatusBadge, { backgroundColor: riskBgColor }]}
          onPress={toggleExitEngine}
        >
          <Text style={styles.exitStatusEmoji}>{exitBadge.emoji}</Text>
          <Text style={[styles.exitStatusText, { color: riskColor }]}>{exitBadge.text}</Text>
          <Ionicons 
            name={showExitEngine ? 'chevron-up' : 'chevron-down'} 
            size={12} 
            color={riskColor} 
          />
        </TouchableOpacity>
      </View>

      {/* Price Row */}
      <View style={styles.priceRow}>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Entry</Text>
          <Text style={styles.priceValue}>₹{formatPrice(trade.entryPrice)}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>LTP</Text>
          <Text style={[styles.priceValue, { color: riskColor }]}>
            ₹{formatPrice(trade.currentLTP)}
          </Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Qty</Text>
          <Text style={styles.priceValue}>
            {trade.currentQuantity}
            {trade.currentQuantity !== trade.quantity && (
              <Text style={styles.qtyTotal}>/{trade.quantity}</Text>
            )}
          </Text>
        </View>
      </View>

      {/* P&L Row with Risk Color */}
      <View style={[styles.pnlRow, { backgroundColor: riskBgColor }]}>
        <View style={styles.pnlItem}>
          <Text style={styles.pnlLabel}>P&L</Text>
          <Text style={[styles.pnlValue, { color: riskColor }]}>
            {trade.pnl >= 0 ? '+' : ''}₹{trade.pnl.toFixed(2)}
          </Text>
        </View>
        <View style={styles.pnlItem}>
          <Text style={styles.pnlLabel}>Return</Text>
          <Text style={[styles.pnlPercent, { color: riskColor }]}>
            {trade.pnlPercent >= 0 ? '+' : ''}{trade.pnlPercent.toFixed(2)}%
          </Text>
        </View>
      </View>
      
      {/* Exit Engine Card (Collapsible) */}
      {isOpen && showExitEngine && (
        <ExitEngineCard trade={trade} />
      )}

      {/* Action Buttons - Only for open positions */}
      {isOpen && (
        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.partialBtn]} 
            onPress={() => onPartialExit(trade)}
          >
            <Ionicons name="remove-circle-outline" size={16} color={colors.warning} />
            <Text style={[styles.actionText, { color: colors.warning }]}>50% Exit</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.fullBtn]} 
            onPress={() => onFullExit(trade)}
          >
            <Ionicons name="checkmark-circle" size={16} color={colors.textPrimary} />
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>Full Exit</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}, (prev, next) => {
  // Custom comparison for memo
  return (
    prev.trade.id === next.trade.id &&
    prev.trade.currentLTP === next.trade.currentLTP &&
    prev.trade.status === next.trade.status &&
    prev.trade.currentQuantity === next.trade.currentQuantity &&
    prev.trade.pnl === next.trade.pnl &&
    prev.trade.riskLevel === next.trade.riskLevel &&
    prev.trade.exitEngineStatus === next.trade.exitEngineStatus &&
    prev.trade.t1Hit === next.trade.t1Hit &&
    prev.trade.slHit === next.trade.slHit
  );
});

PositionCard.displayName = 'PositionCard';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  closedContainer: {
    opacity: 0.6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingBottom: spacing.sm,
  },
  symbolSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  symbol: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  directionBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  directionText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 9,
  },
  typeBadge: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 9,
  },
  exitStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  exitStatusEmoji: {
    fontSize: 12,
  },
  exitStatusText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 10,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  priceItem: {
    alignItems: 'center',
    flex: 1,
  },
  priceLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
    fontSize: 10,
  },
  priceValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  qtyTotal: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  pnlRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.md,
    borderRadius: 8,
  },
  pnlItem: {
    alignItems: 'center',
  },
  pnlLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
    fontSize: 10,
  },
  pnlValue: {
    ...typography.body,
    fontWeight: '700',
  },
  pnlPercent: {
    ...typography.body,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  partialBtn: {
    backgroundColor: colors.warningBg,
  },
  fullBtn: {
    backgroundColor: colors.primary,
  },
  actionText: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
});

export default PositionCard;
