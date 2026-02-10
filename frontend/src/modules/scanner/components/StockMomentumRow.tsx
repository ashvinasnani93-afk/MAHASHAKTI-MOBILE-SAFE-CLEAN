// ==========================================
// STOCK MOMENTUM ROW COMPONENT
// Memoized row for stock momentum scanner
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { StockMomentumItem, ConfidenceTag } from '../../../types/scanner.types';
import { SignalType } from '../../../types/api.types';

interface Props {
  item: StockMomentumItem;
  onPress: (item: StockMomentumItem) => void;
}

const getSignalColor = (signal: SignalType): string => {
  switch (signal) {
    case 'BUY':
    case 'STRONG_BUY':
      return colors.success;
    case 'SELL':
    case 'STRONG_SELL':
      return colors.error;
    default:
      return colors.textSecondary;
  }
};

const getConfidenceColor = (tag: ConfidenceTag): string => {
  switch (tag) {
    case 'HIGH':
      return colors.success;
    case 'MEDIUM':
      return colors.warning;
    case 'LOW':
      return colors.textSecondary;
    default:
      return colors.textSecondary;
  }
};

const getMomentumLabel = (percentMove: number): string => {
  if (percentMove >= 20) return 'Expansion';
  if (percentMove >= 15) return 'Strong';
  if (percentMove >= 10) return 'Momentum';
  return 'Move';
};

const StockMomentumRow = React.memo<Props>(
  ({ item, onPress }) => {
    return (
      <TouchableOpacity
        style={[
          styles.container,
          item.isUpperCircuitTrap && styles.trapContainer,
        ]}
        onPress={() => onPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.leftSection}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <View style={styles.tagsRow}>
            {item.breakoutConfirmed && (
              <View style={styles.breakoutTag}>
                <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                <Text style={styles.breakoutTagText}>Confirmed</Text>
              </View>
            )}
            {item.isUpperCircuitTrap && (
              <View style={styles.trapTag}>
                <Ionicons name="warning" size={12} color={colors.error} />
                <Text style={styles.trapTagText}>UC Trap</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.centerSection}>
          <Text style={styles.price}>₹{item.price.toFixed(2)}</Text>
          <View style={styles.moveRow}>
            <Text style={[styles.percentMove, { color: colors.success }]}>
              +{item.percentMove.toFixed(2)}%
            </Text>
            <Text style={styles.momentumLabel}>{getMomentumLabel(item.percentMove)}</Text>
          </View>
        </View>

        <View style={styles.rightSection}>
          <View style={styles.volumeRow}>
            <Ionicons name="bar-chart" size={14} color={colors.primary} />
            <Text style={styles.volumeRatio}>{item.volumeRatio.toFixed(1)}x</Text>
          </View>
          <View style={[styles.signalBadge, { backgroundColor: getSignalColor(item.signal) }]}>
            <Text style={styles.signalText}>{item.signal}</Text>
          </View>
          <View style={[styles.confidenceBadge, { borderColor: getConfidenceColor(item.confidenceTag) }]}>
            <Text style={[styles.confidenceText, { color: getConfidenceColor(item.confidenceTag) }]}>
              {item.confidenceTag}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.item.symbol === nextProps.item.symbol &&
      prevProps.item.price === nextProps.item.price &&
      prevProps.item.percentMove === nextProps.item.percentMove &&
      prevProps.item.signal === nextProps.item.signal &&
      prevProps.item.confidenceTag === nextProps.item.confidenceTag
    );
  }
);

StockMomentumRow.displayName = 'StockMomentumRow';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    height: 85,
  },
  trapContainer: {
    backgroundColor: colors.errorBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.error,
  },
  leftSection: {
    flex: 2,
  },
  symbol: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  breakoutTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  breakoutTagText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
    fontSize: 10,
  },
  trapTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  trapTagText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
    fontSize: 10,
  },
  centerSection: {
    flex: 2,
    alignItems: 'center',
  },
  price: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  percentMove: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  momentumLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rightSection: {
    flex: 2,
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  volumeRatio: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  signalBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  signalText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  confidenceBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  confidenceText: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 10,
  },
});

export default StockMomentumRow;
