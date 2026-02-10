// ==========================================
// OPTION BLAST ROW COMPONENT
// Memoized row for explosive option contracts
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { OptionBlastItem, BlastTag } from '../../../types/scanner.types';

interface Props {
  item: OptionBlastItem;
  onPress: (item: OptionBlastItem) => void;
}

const getBlastIcon = (tag: BlastTag): string => {
  switch (tag) {
    case 'EARLY_BLAST':
      return '🔥';
    case 'MOMENTUM_BURST':
      return '🚀';
    case 'FULL_EXPLOSION':
      return '💣';
    default:
      return '⚡';
  }
};

const getBlastColor = (tag: BlastTag): string => {
  switch (tag) {
    case 'EARLY_BLAST':
      return colors.warning;
    case 'MOMENTUM_BURST':
      return colors.primary;
    case 'FULL_EXPLOSION':
      return colors.error;
    default:
      return colors.textSecondary;
  }
};

const OptionBlastRow = React.memo<Props>(
  ({ item, onPress }) => {
    const strikeDisplay = `${item.symbol} ${item.strike} ${item.optionType}`;
    
    return (
      <TouchableOpacity
        style={styles.container}
        onPress={() => onPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.topRow}>
          <View style={styles.strikeSection}>
            <Text style={styles.strike}>{strikeDisplay}</Text>
            <View style={[styles.blastBadge, { backgroundColor: getBlastColor(item.blastTag) }]}>
              <Text style={styles.blastIcon}>{getBlastIcon(item.blastTag)}</Text>
              <Text style={styles.blastText}>
                {item.blastTag.replace('_', ' ')}
              </Text>
            </View>
          </View>
          <View style={styles.moveSection}>
            <Text style={styles.percentMove}>+{item.percentMove.toFixed(0)}%</Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceInfo}>
            <Text style={styles.label}>Entry Zone</Text>
            <Text style={styles.value}>₹{item.entryZone.toFixed(2)}</Text>
          </View>
          <View style={styles.priceInfo}>
            <Text style={styles.label}>Current LTP</Text>
            <Text style={[styles.value, styles.ltpValue]}>₹{item.currentLTP.toFixed(2)}</Text>
          </View>
          <View style={styles.priceInfo}>
            <Text style={styles.label}>Open</Text>
            <Text style={styles.value}>₹{item.openPrice.toFixed(2)}</Text>
          </View>
          <View style={styles.volumeInfo}>
            <Ionicons name="bar-chart" size={14} color={colors.primary} />
            <Text style={styles.volumeRatio}>{item.volumeRatio.toFixed(1)}x</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.item.id === nextProps.item.id &&
      prevProps.item.currentLTP === nextProps.item.currentLTP &&
      prevProps.item.percentMove === nextProps.item.percentMove &&
      prevProps.item.blastTag === nextProps.item.blastTag
    );
  }
);

OptionBlastRow.displayName = 'OptionBlastRow';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    height: 100,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  strikeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  strike: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  blastBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
    gap: 4,
  },
  blastIcon: {
    fontSize: 12,
  },
  blastText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 10,
  },
  moveSection: {
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  percentMove: {
    ...typography.body,
    color: colors.success,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceInfo: {
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  value: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  ltpValue: {
    color: colors.success,
  },
  volumeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  volumeRatio: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default OptionBlastRow;
