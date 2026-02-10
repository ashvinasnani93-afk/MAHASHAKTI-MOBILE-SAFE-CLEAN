// ==========================================
// INDEX MOMENTUM TAB - REAL BACKEND
// No Mock Data - Uses scanner.service.ts
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { useScannerStore } from '../../../store/scannerStore';
import { useRenderCounter } from '../../../utils/performance';
import scannerService, { ScannerIndexItem, ScannerFilter } from '../../../services/scanner.service';

// Filter options
const FILTERS: { key: ScannerFilter; label: string; icon: string }[] = [
  { key: 'ALL', label: 'All', icon: 'list' },
  { key: 'HIGH_IMPACT', label: 'High Impact', icon: 'flash' },
  { key: 'BREAKOUT', label: 'Breakout', icon: 'rocket' },
  { key: 'VOLUME_SURGE', label: 'Volume', icon: 'bar-chart' },
];

const IndexMomentumTab: React.FC = () => {
  const renderCount = useRenderCounter('IndexMomentumTab', 5);

  const router = useRouter();
  
  // Local state
  const [data, setData] = useState<ScannerIndexItem[]>([]);
  const [filteredData, setFilteredData] = useState<ScannerIndexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ScannerFilter>('ALL');
  
  const hasFetchedRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch data from real backend
  const fetchData = useCallback(async () => {
    
    try {
      setLoading(true);
      setError(null);
      
      const results = await scannerService.scanIndexMomentum();
      
      setData(results);
      setFilteredData(scannerService.filterResults(results, activeFilter));
      
    } catch (err: any) {
      console.error('[IndexMomentum] Fetch error:', err.message);
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  // Apply filter when changed
  useEffect(() => {
    setFilteredData(scannerService.filterResults(data, activeFilter));
  }, [activeFilter, data]);

  // Initial fetch and auto-refresh
  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchData();
    }
    
    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(() => {
      fetchData();
    }, 30000);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: ScannerIndexItem) => {
    router.push(`/detail?symbol=${item.symbol}&type=INDEX&source=SCANNER`);
  }, [router]);

  const handleFilterPress = useCallback((filter: ScannerFilter) => {
    setActiveFilter(filter);
  }, []);

  // ==========================================
  // RENDER ITEM
  // ==========================================
  const renderItem = useCallback(({ item }: { item: ScannerIndexItem }) => {
    const isPositive = item.percentChange >= 0;
    const signalColor = getSignalColor(item.signal);
    
    return (
      <TouchableOpacity 
        style={[styles.itemCard, item.isHighImpact && styles.highImpactCard]}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        {/* High Impact Badge */}
        {item.isHighImpact && (
          <View style={styles.highImpactBadge}>
            <Ionicons name="flash" size={10} color={colors.textPrimary} />
            <Text style={styles.highImpactText}>HIGH IMPACT</Text>
          </View>
        )}
        
        {/* No Trade Zone Warning */}
        {item.noTradeZone && (
          <View style={styles.noTradeZoneBadge}>
            <Ionicons name="ban" size={10} color={colors.textPrimary} />
            <Text style={styles.noTradeZoneText}>NO TRADE</Text>
          </View>
        )}
        
        {/* Main Row */}
        <View style={styles.mainRow}>
          <View style={styles.symbolSection}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          <View style={styles.changeSection}>
            <Text style={[styles.changeText, { color: isPositive ? colors.success : colors.error }]}>
              {isPositive ? '+' : ''}{item.percentChange.toFixed(2)}%
            </Text>
            <Text style={[styles.changeAbsolute, { color: isPositive ? colors.success : colors.error }]}>
              {isPositive ? '+' : ''}{item.change.toFixed(2)}
            </Text>
          </View>
          
          <View style={[styles.signalBadge, { backgroundColor: signalColor }]}>
            <Text style={styles.signalText}>{item.signal}</Text>
          </View>
        </View>
        
        {/* Tags Row */}
        <View style={styles.tagsRow}>
          {/* Trend */}
          <View style={[styles.tag, { borderColor: getTrendColor(item.trend) }]}>
            <Ionicons 
              name={item.trend === 'UPTREND' ? 'trending-up' : item.trend === 'DOWNTREND' ? 'trending-down' : 'remove'} 
              size={12} 
              color={getTrendColor(item.trend)} 
            />
            <Text style={[styles.tagText, { color: getTrendColor(item.trend) }]}>
              {item.trend} ({item.trendStrength})
            </Text>
          </View>
          
          {/* RSI */}
          <View style={[styles.tag, { borderColor: getRSIColor(item.rsi) }]}>
            <Text style={[styles.tagText, { color: getRSIColor(item.rsi) }]}>
              RSI: {item.rsi.toFixed(0)}
            </Text>
          </View>
          
          {/* Volatility */}
          <View style={[styles.tag, { borderColor: getVolatilityColor(item.volatility) }]}>
            <Ionicons name="pulse" size={10} color={getVolatilityColor(item.volatility)} />
            <Text style={[styles.tagText, { color: getVolatilityColor(item.volatility) }]}>
              {item.volatility}
            </Text>
          </View>
          
          {/* Breakout */}
          {item.isBreakout && (
            <View style={[styles.tag, styles.breakoutTag]}>
              <Ionicons name="rocket" size={10} color={colors.success} />
              <Text style={[styles.tagText, { color: colors.success }]}>
                {item.breakoutType || 'BREAKOUT'}
              </Text>
            </View>
          )}
          
          {/* Volume */}
          {item.isVolumeSurge && (
            <View style={[styles.tag, styles.volumeTag]}>
              <Ionicons name="bar-chart" size={10} color={colors.primary} />
              <Text style={[styles.tagText, { color: colors.primary }]}>VOL+</Text>
            </View>
          )}
          
          {/* HTF Aligned */}
          {item.htfAligned && (
            <View style={[styles.tag, styles.htfTag]}>
              <Ionicons name="layers" size={10} color={colors.success} />
              <Text style={[styles.tagText, { color: colors.success }]}>HTF</Text>
            </View>
          )}
        </View>
        
        {/* Confidence */}
        <View style={styles.confidenceRow}>
          <Text style={styles.confidenceLabel}>Confidence:</Text>
          <Text style={[styles.confidenceValue, { color: getConfidenceColor(item.confidence) }]}>
            {item.confidence}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: ScannerIndexItem) => item.id, []);

  // ==========================================
  // RENDER
  // ==========================================
  if (loading && data.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning indices...</Text>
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
      
      {/* Error Banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Results List */}
      <FlatList
        data={filteredData}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>
              {activeFilter === 'ALL' ? 'Scanning Markets...' : `No ${activeFilter.replace('_', ' ')} setups found`}
            </Text>
            <Text style={styles.emptyText}>
              Pull down to refresh or change filter
            </Text>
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
        contentContainerStyle={filteredData.length === 0 && styles.emptyList}
      />
    </View>
  );
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================
const getSignalColor = (signal: string): string => {
  switch (signal) {
    case 'STRONG_BUY': return colors.strongBuy || '#00C853';
    case 'BUY': return colors.buy || '#4CAF50';
    case 'STRONG_SELL': return colors.strongSell || '#FF1744';
    case 'SELL': return colors.sell || '#F44336';
    default: return colors.wait || '#9E9E9E';
  }
};

const getTrendColor = (trend: string): string => {
  if (trend === 'UPTREND') return colors.success;
  if (trend === 'DOWNTREND') return colors.error;
  return colors.textSecondary;
};

const getRSIColor = (rsi: number): string => {
  if (rsi > 70) return colors.error;
  if (rsi < 30) return colors.success;
  return colors.textSecondary;
};

const getVolatilityColor = (volatility: string): string => {
  if (volatility === 'EXTREME') return colors.error;
  if (volatility === 'HIGH') return colors.warning;
  return colors.success;
};

const getConfidenceColor = (confidence: string): string => {
  if (confidence === 'HIGH') return colors.success;
  if (confidence === 'MEDIUM') return colors.warning;
  return colors.error;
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
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.textPrimary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    flex: 1,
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
    backgroundColor: colors.warningBg || colors.surface,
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
  noTradeZoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
    gap: 4,
  },
  noTradeZoneText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 9,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  symbolSection: {
    flex: 1,
  },
  symbolText: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  ltpText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  changeSection: {
    alignItems: 'flex-end',
    marginRight: spacing.md,
  },
  changeText: {
    ...typography.body,
    fontWeight: '700',
  },
  changeAbsolute: {
    ...typography.caption,
  },
  signalBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  signalText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  tagText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
  },
  breakoutTag: {
    borderColor: colors.success,
    backgroundColor: colors.successBg,
  },
  volumeTag: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  htfTag: {
    borderColor: colors.success,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  confidenceLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  confidenceValue: {
    ...typography.caption,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textAlign: 'center',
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

export default React.memo(IndexMomentumTab);
