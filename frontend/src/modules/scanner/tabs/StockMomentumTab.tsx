// ==========================================
// STOCK MOMENTUM TAB - ENGINE SYNC PENDING
// Backend stock signal support not available yet
// Shows pending state with clear message
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { useRenderCounter } from '../../../utils/performance';
import scannerService, { ScannerStockItem, ScannerFilter } from '../../../services/scanner.service';

// Filter options
const FILTERS: { key: ScannerFilter; label: string; icon: string }[] = [
  { key: 'ALL', label: 'All', icon: 'list' },
  { key: 'HIGH_IMPACT', label: 'High Impact', icon: 'flash' },
  { key: 'BREAKOUT', label: 'Breakout', icon: 'rocket' },
];

const StockMomentumTab: React.FC = () => {
  const renderCount = useRenderCounter('StockMomentumTab', 5);

  // Local state
  const [data, setData] = useState<ScannerStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ScannerFilter>('ALL');
  const [engineStatus, setEngineStatus] = useState<'SYNCING' | 'PENDING' | 'READY'>('PENDING');
  
  const hasFetchedRef = useRef(false);

  // Fetch data from backend
  const fetchData = useCallback(async () => {
    
    try {
      setLoading(true);
      setError(null);
      
      const results = await scannerService.scanStockMomentum();
      
      if (results.length === 0) {
        // Backend doesn't support stock signals yet
        setEngineStatus('PENDING');
        setData([]);
      } else {
        setEngineStatus('READY');
        setData(results);
      }
      
    } catch (err: any) {
      console.error('[StockMomentum] Fetch error:', err.message);
      setError(err.message || 'Failed to fetch data');
      setEngineStatus('PENDING');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchData();
    }
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleFilterPress = useCallback((filter: ScannerFilter) => {
    setActiveFilter(filter);
  }, []);

  // ==========================================
  // RENDER ITEM (for when backend supports it)
  // ==========================================
  const renderItem = useCallback(({ item }: { item: ScannerStockItem }) => {
    const isPositive = item.percentMove >= 0;
    
    return (
      <TouchableOpacity 
        style={[styles.itemCard, item.isHighImpact && styles.highImpactCard]}
        activeOpacity={0.7}
      >
        {item.isHighImpact && (
          <View style={styles.highImpactBadge}>
            <Ionicons name="flash" size={10} color={colors.textPrimary} />
            <Text style={styles.highImpactText}>HIGH IMPACT</Text>
          </View>
        )}
        
        <View style={styles.mainRow}>
          <View style={styles.symbolSection}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.nameText}>{item.name}</Text>
          </View>
          
          <View style={styles.priceSection}>
            <Text style={styles.priceText}>₹{item.ltp.toFixed(2)}</Text>
            <Text style={[styles.changeText, { color: isPositive ? colors.success : colors.error }]}>
              {isPositive ? '+' : ''}{item.percentMove.toFixed(2)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }, []);

  const keyExtractor = useCallback((item: ScannerStockItem) => item.id, []);

  // ==========================================
  // RENDER
  // ==========================================
  if (loading && data.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Checking engine status...</Text>
      </View>
    );
  }

  // Engine Sync Pending State
  if (engineStatus === 'PENDING') {
    return (
      <View style={styles.container}>
        {/* Filter Bar (disabled) */}
        <View style={styles.filterBar}>
          {FILTERS.map((filter) => (
            <View
              key={filter.key}
              style={[styles.filterButton, styles.filterButtonDisabled]}
            >
              <Ionicons name={filter.icon as any} size={14} color={colors.textTertiary} />
              <Text style={styles.filterTextDisabled}>{filter.label}</Text>
            </View>
          ))}
        </View>
        
        {/* Pending State */}
        <View style={styles.pendingContainer}>
          <View style={styles.pendingIcon}>
            <Ionicons name="hourglass-outline" size={64} color={colors.warning} />
          </View>
          
          <Text style={styles.pendingTitle}>Engine Sync Pending</Text>
          
          <Text style={styles.pendingDescription}>
            Stock momentum scanning is not yet available.
            {'\n\n'}
            The backend intelligence engine currently supports:
          </Text>
          
          <View style={styles.supportedList}>
            <View style={styles.supportedItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.supportedText}>Index Momentum (NIFTY, BANKNIFTY, FINNIFTY)</Text>
            </View>
            <View style={styles.supportedItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.supportedText}>Option Blast Scanner</Text>
            </View>
            <View style={styles.supportedItem}>
              <Ionicons name="time-outline" size={20} color={colors.warning} />
              <Text style={styles.supportedTextPending}>Stock Momentum - Coming Soon</Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={onRefresh}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={18} color={colors.textPrimary} />
            <Text style={styles.refreshButtonText}>Check Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filter Bar */}
      <View style={styles.filterBar}>
        {FILTERS.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[styles.filterButton, activeFilter === filter.key && styles.filterButtonActive]}
            onPress={() => handleFilterPress(filter.key)}
          >
            <Ionicons 
              name={filter.icon as any} 
              size={14} 
              color={activeFilter === filter.key ? colors.textPrimary : colors.textSecondary} 
            />
            <Text style={[
              styles.filterText,
              activeFilter === filter.key && styles.filterTextActive
            ]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Results List */}
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="rocket" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No stocks found</Text>
            <Text style={styles.emptyText}>Pull down to refresh</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={data.length === 0 && styles.emptyList}
      />
    </View>
  );
};

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 16,
    backgroundColor: colors.surfaceElevated,
    gap: 4,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  filterButtonDisabled: {
    backgroundColor: colors.border,
    opacity: 0.5,
  },
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.textPrimary,
  },
  filterTextDisabled: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
  },
  pendingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  pendingIcon: {
    marginBottom: spacing.lg,
  },
  pendingTitle: {
    ...typography.h2,
    color: colors.warning,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  pendingDescription: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  supportedList: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  supportedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  supportedText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  supportedTextPending: {
    ...typography.body,
    color: colors.warning,
    flex: 1,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  refreshButtonText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  itemCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.border,
  },
  highImpactCard: {
    borderLeftColor: colors.warning,
  },
  highImpactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
    gap: 4,
  },
  highImpactText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 9,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  symbolSection: {
    flex: 1,
  },
  symbolText: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  nameText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  priceSection: {
    alignItems: 'flex-end',
  },
  priceText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  changeText: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyList: {
    flex: 1,
  },
});

export default React.memo(StockMomentumTab);
