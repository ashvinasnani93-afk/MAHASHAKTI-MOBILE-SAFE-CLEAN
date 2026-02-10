// ==========================================
// SCANNER EMPTY STATE COMPONENT
// Shows when no scanner results available
// ==========================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { ScannerTab } from '../../../types/scanner.types';

interface Props {
  tabType: ScannerTab;
}

const getEmptyStateContent = (tabType: ScannerTab) => {
  switch (tabType) {
    case 'INDEX_MOMENTUM':
      return {
        icon: 'trending-up',
        title: 'No Index Momentum',
        message: 'No indices showing significant momentum signals currently. Market may be consolidating.',
      };
    case 'OPTION_BLAST':
      return {
        icon: 'flash',
        title: 'No Option Blasts',
        message: 'No explosive option moves detected. These are rare opportunities that appear during high volatility.',
      };
    case 'STOCK_MOMENTUM':
      return {
        icon: 'rocket',
        title: 'No Stock Momentum',
        message: 'No stocks showing 10%+ moves with volume confirmation. Market may be range-bound.',
      };
    default:
      return {
        icon: 'search',
        title: 'No Results',
        message: 'No scanner results available.',
      };
  }
};

const ScannerEmptyState: React.FC<Props> = ({ tabType }) => {
  const content = getEmptyStateContent(tabType);

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name={content.icon as any} size={48} color={colors.textSecondary} />
      </View>
      <Text style={styles.title}>{content.title}</Text>
      <Text style={styles.message}>{content.message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default ScannerEmptyState;
