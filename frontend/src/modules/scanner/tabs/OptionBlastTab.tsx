// ==========================================
// OPTION BLAST TAB - REAL BACKEND
// No Mock Data - Uses scanner.service.ts
// Explosive Move Radar for Options
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { useRenderCounter } from '../../../utils/performance';
import scannerService, { ScannerOptionItem, ScannerFilter } from '../../../services/scanner.service';

// Filter options for options
const FILTERS: { key: ScannerFilter; label: string; icon: string }[] = [
  { key: 'ALL', label: 'All', icon: 'list' },
  { key: 'HIGH_IMPACT', label: 'Explosive', icon: 'flash' },
  { key: 'OI_SHIFT', label: 'OI Shift', icon: 'swap-horizontal' },
  { key: 'VOLUME_SURGE', label: 'Volume', icon: 'bar-chart' },
];

// Symbols for option scanning
const OPTION_SYMBOLS = ['NIFTY', 'BANKNIFTY'];

const OptionBlastTab: React.FC = () => {
  const renderCount = useRenderCounter('OptionBlastTab', 5);

  const router = useRouter();
  
  // Local state
  const [data, setData] = useState<ScannerOptionItem[]>([]);
  const [filteredData, setFilteredData] = useState<ScannerOptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ScannerFilter>('ALL');
  const [activeSymbol, setActiveSymbol] = useState<string>('NIFTY');
  
  const hasFetchedRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch data from real backend
  const fetchData = useCallback(async () => {
    
    try {
      setLoading(true);
      setError(null);
      
      const results = await scannerService.scanOptionBlast(activeSymbol);
      
      setData(results);
      setFilteredData(scannerService.filterResults(results, activeFilter));
      
    } catch (err: any) {
      console.error('[OptionBlast] Fetch error:', err.message);
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [activeSymbol, activeFilter]);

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

  // Refetch when symbol changes
  useEffect(() => {
    fetchData();
  }, [activeSymbol]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: ScannerOptionItem) => {
    router.push(`/detail?symbol=${item.symbol}&strike=${item.strike}&type=${item.optionType}&source=SCANNER`);
  }, [router]);

  const handleFilterPress = useCallback((filter: ScannerFilter) => {
    setActiveFilter(filter);
  }, []);

  const handleSymbolPress = useCallback((symbol: string) => {
    setActiveSymbol(symbol);
    hasFetchedRef.current = false; // Force refetch
  }, []);

  // ==========================================
  // GET BLAST TAG COLOR
  // ==========================================
  const getBlastColor = (tag: string): string => {
    switch (tag) {
      case 'FULL_EXPLOSION': return colors.error;
      case 'MOMENTUM_BURST': return colors.warning;
      case 'EARLY_BLAST': return colors.success;
      default: return colors.textSecondary;
    }
  };

  // ==========================================
  // RENDER ITEM
  // ==========================================
  const renderItem = useCallback(({ item }: { item: ScannerOptionItem }) => {
    const blastColor = getBlastColor(item.blastTag);
    const isOIPositive = item.oiChange >= 0;
    
    return (
      <TouchableOpacity 
        style={[styles.itemCard, item.isHighImpact && styles.explosiveCard]}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        {/* Blast Badge */}
        {item.blastTag !== 'NORMAL' && (
          <View style={[styles.blastBadge, { backgroundColor: blastColor }]}>
            <Ionicons name="flash" size={10} color={colors.textPrimary} />
            <Text style={styles.blastText}>{item.blastTag.replace('_', ' ')}</Text>
          </View>
        )}
        
        {/* Main Row */}
        <View style={styles.mainRow}>
          <View style={styles.strikeSection}>
            <Text style={styles.strikeText}>{item.symbol} {item.strike}</Text>
            <Text style={[styles.optionType, { color: item.optionType === 'CE' ? colors.success : colors.error }]}>
              {item.optionType}
            </Text>
          </View>
          
          <View style={styles.ltpSection}>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          <View style={[
            styles.signalBadge, 
            { backgroundColor: item.signal === 'BUY' || item.signal === 'STRONG_BUY' ? colors.success : colors.error }
          ]}>
            <Text style={styles.signalText}>{item.signal}</Text>
          </View>
        </View>
        
        {/* OI Row */}
        <View style={styles.oiRow}>
          <View style={styles.oiItem}>
            <Text style={styles.oiLabel}>OI:</Text>
            <Text style={styles.oiValue}>{formatNumber(item.oi)}</Text>
          </View>
          
          <View style={styles.oiItem}>
            <Text style={styles.oiLabel}>OI Chg:</Text>
            <Text style={[styles.oiChange, { color: isOIPositive ? colors.success : colors.error }]}>
              {isOIPositive ? '+' : ''}{item.oiChangePercent.toFixed(1)}%
            </Text>
          </View>
          
          <View style={styles.oiItem}>
            <Text style={styles.oiLabel}>Vol:</Text>
            <Text style={styles.oiValue}>{formatNumber(item.volume)}</Text>
          </View>
        </View>
        
        {/* Tags Row */}
        <View style={styles.tagsRow}>
          {item.isOIShift && (
            <View style={[styles.tag, styles.oiShiftTag]}>
              <Ionicons name="swap-horizontal" size={10} color={colors.primary} />
              <Text style={[styles.tagText, { color: colors.primary }]}>OI SHIFT</Text>
            </View>
          )}
          
          {item.isVolumeSurge && (
            <View style={[styles.tag, styles.volumeTag]}>
              <Ionicons name="bar-chart" size={10} color={colors.success} />
              <Text style={[styles.tagText, { color: colors.success }]}>VOL SURGE</Text>
            </View>
          )}
          
          {item.isHighImpact && (
            <View style={[styles.tag, styles.explosiveTag]}>
              <Ionicons name="flash" size={10} color={colors.warning} />
              <Text style={[styles.tagText, { color: colors.warning }]}>EXPLOSIVE</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: ScannerOptionItem) => item.id, []);

  // ==========================================
  // RENDER
  // ==========================================
  if (loading && data.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning option chain...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Symbol Selector */}
      <View style={styles.symbolBar}>
        {OPTION_SYMBOLS.map((symbol) => (
          <TouchableOpacity
            key={symbol}
            style={[styles.symbolButton, activeSymbol === symbol && styles.symbolButtonActive]}
            onPress={() => handleSymbolPress(symbol)}
          >
            <Text style={[
              styles.symbolButtonText,
              activeSymbol === symbol && styles.symbolButtonTextActive
            ]}>
              {symbol}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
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
              size={12} 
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
            <Ionicons name="flame" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>
              {activeFilter === 'ALL' ? 'Scanning for explosions...' : `No ${activeFilter.replace('_', ' ')} options found`}
            </Text>
            <Text style={styles.emptyText}>
              Options with significant OI changes or volume surges will appear here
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
const formatNumber = (num: number): string => {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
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
  symbolBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  symbolButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.surfaceElevated,
  },
  symbolButtonActive: {
    backgroundColor: colors.primary,
  },
  symbolButtonText: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  symbolButtonTextActive: {
    color: colors.textPrimary,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    gap: 3,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 10,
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
  explosiveCard: {
    borderLeftColor: colors.warning,
    backgroundColor: colors.warningBg || colors.surface,
  },
  blastBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
    gap: 4,
  },
  blastText: {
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
  strikeSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  strikeText: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  optionType: {
    ...typography.body,
    fontWeight: '700',
  },
  ltpSection: {
    marginRight: spacing.md,
  },
  ltpText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  signalBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  signalText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  oiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    padding: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  oiItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  oiLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  oiValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  oiChange: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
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
    fontSize: 9,
    fontWeight: '600',
  },
  oiShiftTag: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  volumeTag: {
    borderColor: colors.success,
    backgroundColor: colors.successBg,
  },
  explosiveTag: {
    borderColor: colors.warning,
    backgroundColor: colors.warningBg || colors.surface,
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

export default React.memo(OptionBlastTab);
