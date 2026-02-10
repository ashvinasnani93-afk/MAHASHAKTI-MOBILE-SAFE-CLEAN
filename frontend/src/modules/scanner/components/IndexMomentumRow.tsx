// ==========================================
// INDEX MOMENTUM ROW COMPONENT
// Memoized row for FlatList performance
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { IndexMomentumItem, StrengthTag } from '../../../types/scanner.types';
import { SignalType } from '../../../types/api.types';

interface Props {
  item: IndexMomentumItem;
  onPress: (item: IndexMomentumItem) => void;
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

const getStrengthBadgeColor = (tag: StrengthTag): string => {
  switch (tag) {
    case 'STRONG_BUY':
      return colors.strongBuy;
    case 'STRONG_SELL':
      return colors.strongSell;
    case 'MODERATE':
      return colors.warning;
    default:
      return colors.textSecondary;
  }
};

const IndexMomentumRow = React.memo<Props>(
  ({ item, onPress }) => {
    return (
      <TouchableOpacity
        style={styles.container}
        onPress={() => onPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.leftSection}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <View style={styles.indicators}>
            {item.breakoutStatus && (
              <View style={styles.breakoutBadge}>
                <Ionicons name="trending-up" size={12} color={colors.success} />
                <Text style={styles.breakoutText}>Breakout</Text>
              </View>
            )}
            {item.volumeExpansion && (
              <View style={styles.volumeBadge}>
                <Ionicons name="bar-chart" size={12} color={colors.primary} />
                <Text style={styles.volumeText}>Vol↑</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.centerSection}>
          <Text style={styles.ltp}>₹{item.ltp.toFixed(2)}</Text>
          <Text style={[
            styles.change,
            { color: item.percentChange >= 0 ? colors.success : colors.error }
          ]}>
            {item.percentChange >= 0 ? '+' : ''}{item.percentChange.toFixed(2)}%
          </Text>
        </View>

        <View style={styles.rightSection}>
          <View style={[styles.signalBadge, { backgroundColor: getSignalColor(item.signal) }]}>
            <Text style={styles.signalText}>{item.signal.replace('_', ' ')}</Text>
          </View>
          <View style={[styles.strengthBadge, { backgroundColor: getStrengthBadgeColor(item.strengthTag) }]}>
            <Text style={styles.strengthText}>
              {item.strengthTag.replace('_', ' ')}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.item.symbol === nextProps.item.symbol &&
      prevProps.item.ltp === nextProps.item.ltp &&
      prevProps.item.signal === nextProps.item.signal &&
      prevProps.item.strengthTag === nextProps.item.strengthTag
    );
  }
);

IndexMomentumRow.displayName = 'IndexMomentumRow';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    height: 80,
  },
  leftSection: {
    flex: 2,
  },
  symbol: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  indicators: {
    flexDirection: 'row',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  breakoutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  breakoutText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
  },
  volumeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryBg,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  volumeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  centerSection: {
    flex: 2,
    alignItems: 'center',
  },
  ltp: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  change: {
    ...typography.bodySmall,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  rightSection: {
    flex: 2,
    alignItems: 'flex-end',
    gap: spacing.xs,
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
  strengthBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
  },
  strengthText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 10,
  },
});

export default IndexMomentumRow;
