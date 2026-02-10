// ==========================================
// INTRADAY STOCKS TAB - FINAL EXECUTION
// Backend Aligned Scanner
// RULE: Show only if backend conditions met
// NO frontend signal generation
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { apiService } from '../../../services/api.service';
import { useRenderCounter } from '../../../utils/performance';

// NIFTY 50 stocks for scanning
const SCAN_STOCKS = [
  'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK',
  'HINDUNILVR', 'SBIN', 'BHARTIARTL', 'ITC', 'KOTAKBANK',
  'LT', 'AXISBANK', 'ASIANPAINT', 'MARUTI', 'SUNPHARMA',
  'TITAN', 'BAJFINANCE', 'WIPRO', 'HCLTECH', 'TATAMOTORS',
];

interface StockScanItem {
  symbol: string;
  ltp: number;
  change: number;
  changePercent: number;
  volume: number;
  avgVolume: number;
  volumeRatio: number;
  trend: string;
  trendStrength: string;
  noTradeZone: boolean;
  candleStrength: string;
  reason: string;
  isQualified: boolean;
}

const IntradayStocksTab: React.FC = () => {
  const renderCount = useRenderCounter('IntradayStocksTab', 5);
  const router = useRouter();
  
  const [data, setData] = useState<StockScanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // FILTER LOGIC (as per execution order):
  // abs(changePercent) >= 1.5
  // AND volumeRatio >= 1.5
  // AND trend !== "SIDEWAYS"
  // AND noTradeZone !== true
  // AND candleStrength !== "WEAK"
  const qualifyStock = (intel: any, ltp: any): StockScanItem | null => {
    if (!intel || !ltp) return null;
    
    const changePercent = ltp.change || 0;
    const volume = ltp.volume || 0;
    const avgVolume = ltp.avgVolume || volume || 1;
    const volumeRatio = avgVolume > 0 ? volume / avgVolume : 1;
    
    const trend = intel.analysis?.trend?.trend || 'SIDEWAYS';
    const trendStrength = intel.analysis?.trend?.strength || 'WEAK';
    const noTradeZone = intel.analysis?.intel?.noTradeZone || false;
    const candleStrength = intel.analysis?.candle?.strength || 'WEAK';
    
    // Qualification criteria
    const meetsChange = Math.abs(changePercent) >= 1.5;
    const meetsVolume = volumeRatio >= 1.5;
    const notSideways = trend !== 'SIDEWAYS';
    const notNoTrade = !noTradeZone;
    const notWeak = candleStrength !== 'WEAK';
    
    const isQualified = meetsChange && meetsVolume && notSideways && notNoTrade && notWeak;
    
    let reason = '';
    if (isQualified) {
      reason = `${changePercent >= 0 ? '📈' : '📉'} ${Math.abs(changePercent).toFixed(1)}% | Vol ${volumeRatio.toFixed(1)}x`;
    } else {
      if (!meetsChange) reason = 'Move < 1.5%';
      else if (!meetsVolume) reason = 'Low volume';
      else if (!notSideways) reason = 'Sideways trend';
      else if (!notNoTrade) reason = 'No Trade Zone';
      else if (!notWeak) reason = 'Weak candle';
    }
    
    return {
      symbol: intel.symbol || ltp.symbol,
      ltp: ltp.ltp || 0,
      change: ltp.change || 0,
      changePercent,
      volume,
      avgVolume,
      volumeRatio,
      trend,
      trendStrength,
      noTradeZone,
      candleStrength,
      reason,
      isQualified,
    };
  };

  const fetchData = useCallback(async () => {
    try {
      const results: StockScanItem[] = [];
      
      // Fetch LTP for all stocks first
      const ltpPromises = SCAN_STOCKS.map(s => 
        apiService.getLTP(s).catch(() => null)
      );
      const ltpResults = await Promise.all(ltpPromises);
      
      // For qualified stocks, fetch full intel
      for (let i = 0; i < SCAN_STOCKS.length; i++) {
        const ltp = ltpResults[i];
        if (!ltp || !ltp.status) continue;
        
        // Quick filter - only fetch intel if change is significant
        const changePercent = Math.abs(ltp.change || 0);
        if (changePercent < 1.0) continue; // Skip if less than 1%
        
        try {
          const intel = await apiService.getSignalIntel(SCAN_STOCKS[i]);
          const item = qualifyStock(intel, ltp);
          if (item) results.push(item);
        } catch (e) {
          // Skip on error
        }
      }
      
      // Sort: Qualified first, then by change %
      results.sort((a, b) => {
        if (a.isQualified !== b.isQualified) return a.isQualified ? -1 : 1;
        return Math.abs(b.changePercent) - Math.abs(a.changePercent);
      });
      
      setData(results);
      setLastUpdate(new Date());
    } catch (error) {
      // Handle error silently
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData().finally(() => setLoading(false));
    
    // Auto refresh every 30 seconds
    intervalRef.current = setInterval(fetchData, 30000);
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: StockScanItem) => {
    // Navigate to detail - backend will provide signal
    router.push(`/detail?symbol=${item.symbol}&type=STOCK&source=SCANNER`);
  }, [router]);

  const renderItem = useCallback(({ item }: { item: StockScanItem }) => {
    const isUp = item.changePercent >= 0;
    
    return (
      <TouchableOpacity 
        style={[
          styles.itemCard,
          item.isQualified && styles.itemCardQualified,
          item.noTradeZone && styles.itemCardBlocked,
        ]}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
        disabled={item.noTradeZone}
      >
        {/* No Trade Zone Banner */}
        {item.noTradeZone && (
          <View style={styles.noTradeZoneBanner}>
            <Ionicons name="ban" size={12} color={colors.error} />
            <Text style={styles.noTradeZoneText}>NO TRADE ZONE</Text>
          </View>
        )}
        
        <View style={styles.mainRow}>
          {/* Symbol & LTP */}
          <View style={styles.symbolSection}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          {/* Change */}
          <View style={[
            styles.changeSection,
            isUp ? styles.changeSectionUp : styles.changeSectionDown
          ]}>
            <Ionicons 
              name={isUp ? 'trending-up' : 'trending-down'} 
              size={16} 
              color={isUp ? colors.success : colors.error} 
            />
            <Text style={[
              styles.changeText,
              { color: isUp ? colors.success : colors.error }
            ]}>
              {isUp ? '+' : ''}{item.changePercent.toFixed(2)}%
            </Text>
          </View>
          
          {/* Qualification Badge */}
          {item.isQualified && (
            <View style={styles.qualifiedBadge}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success} />
            </View>
          )}
        </View>
        
        {/* Info Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Vol</Text>
            <Text style={styles.infoValue}>{item.volumeRatio.toFixed(1)}x</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Trend</Text>
            <Text style={[
              styles.infoValue,
              item.trend === 'UPTREND' && { color: colors.success },
              item.trend === 'DOWNTREND' && { color: colors.error },
            ]}>
              {item.trend.substring(0, 4)}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Candle</Text>
            <Text style={styles.infoValue}>{item.candleStrength.substring(0, 4)}</Text>
          </View>
        </View>
        
        {/* Reason */}
        <Text style={[
          styles.reasonText,
          item.isQualified && styles.reasonTextQualified
        ]}>
          {item.reason}
        </Text>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: StockScanItem) => item.symbol, []);

  const qualifiedCount = data.filter(d => d.isQualified).length;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning stocks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {qualifiedCount} Qualified / {data.length} Scanned
        </Text>
        {lastUpdate && (
          <Text style={styles.headerTime}>
            {lastUpdate.toLocaleTimeString()}
          </Text>
        )}
      </View>
      
      {/* Filter Info */}
      <View style={styles.filterInfo}>
        <Ionicons name="filter" size={12} color={colors.textTertiary} />
        <Text style={styles.filterText}>
          ≥1.5% move | ≥1.5x volume | Not sideways | Strong candle
        </Text>
      </View>
      
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No stocks qualify</Text>
            <Text style={styles.emptySubtitle}>Waiting for momentum...</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={data.length === 0 && styles.emptyList}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md },
  loadingText: { ...typography.body, color: colors.textSecondary },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  headerTime: { ...typography.caption, color: colors.textTertiary },
  filterInfo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, backgroundColor: colors.surfaceElevated, gap: spacing.xs },
  filterText: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  itemCard: { backgroundColor: colors.surface, marginHorizontal: spacing.md, marginTop: spacing.sm, padding: spacing.md, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: colors.border },
  itemCardQualified: { borderLeftColor: colors.success, backgroundColor: colors.successBg || colors.surface },
  itemCardBlocked: { borderLeftColor: colors.error, opacity: 0.7 },
  noTradeZoneBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.errorBg, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4, gap: spacing.xs, marginBottom: spacing.sm, alignSelf: 'flex-start' },
  noTradeZoneText: { ...typography.caption, color: colors.error, fontWeight: '700', fontSize: 10 },
  mainRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  symbolSection: { flex: 1 },
  symbolText: { ...typography.h3, color: colors.textPrimary, fontWeight: '700' },
  ltpText: { ...typography.bodySmall, color: colors.textSecondary },
  changeSection: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 8, gap: spacing.xs },
  changeSectionUp: { backgroundColor: colors.successBg || '#0D2818' },
  changeSectionDown: { backgroundColor: colors.errorBg || '#2D1414' },
  changeText: { ...typography.body, fontWeight: '700' },
  qualifiedBadge: { padding: spacing.xs },
  infoRow: { flexDirection: 'row', marginTop: spacing.sm, gap: spacing.lg },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  infoLabel: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  infoValue: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  reasonText: { ...typography.caption, color: colors.textTertiary, marginTop: spacing.sm },
  reasonTextQualified: { color: colors.success },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptySubtitle: { ...typography.body, color: colors.textSecondary },
  emptyList: { flex: 1 },
});

export default React.memo(IntradayStocksTab);
