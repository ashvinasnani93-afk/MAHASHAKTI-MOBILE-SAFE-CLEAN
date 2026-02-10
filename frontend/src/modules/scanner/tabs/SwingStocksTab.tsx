// ==========================================
// SWING STOCKS TAB
// Backend Aligned Scanner
// RULE: Show only if structure buildup detected
// trend.strength === "STRONG"
// momentum.confirmed === true
// compression.active === true
// noTradeZone !== true
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { apiService } from '../../../services/api.service';
import { useRenderCounter } from '../../../utils/performance';

const SWING_STOCKS = [
  'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK',
  'SBIN', 'BHARTIARTL', 'ITC', 'KOTAKBANK', 'LT',
  'AXISBANK', 'MARUTI', 'SUNPHARMA', 'TITAN', 'BAJFINANCE',
];

interface SwingStockItem {
  symbol: string;
  ltp: number;
  trend: string;
  trendStrength: string;
  momentumConfirmed: boolean;
  compressionActive: boolean;
  noTradeZone: boolean;
  isQualified: boolean;
  reason: string;
}

const SwingStocksTab: React.FC = () => {
  const renderCount = useRenderCounter('SwingStocksTab', 5);
  const router = useRouter();
  
  const [data, setData] = useState<SwingStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const results: SwingStockItem[] = [];
      
      for (const symbol of SWING_STOCKS) {
        try {
          const [intel, ltp] = await Promise.all([
            apiService.getSignalIntel(symbol),
            apiService.getLTP(symbol),
          ]);
          
          if (!intel || !ltp) continue;
          
          const trend = intel.analysis?.trend?.trend || 'SIDEWAYS';
          const trendStrength = intel.analysis?.trend?.strength || 'WEAK';
          const momentumConfirmed = intel.analysis?.momentum?.confirmed || false;
          const compressionActive = intel.analysis?.compression?.active || false;
          const noTradeZone = intel.analysis?.intel?.noTradeZone || false;
          
          // Qualification for swing
          const isStrong = trendStrength === 'STRONG';
          const hasMomentum = momentumConfirmed;
          const hasCompression = compressionActive;
          const notBlocked = !noTradeZone;
          
          const isQualified = isStrong && hasMomentum && hasCompression && notBlocked;
          
          let reason = '';
          if (isQualified) {
            reason = '📊 STRUCTURE BUILDUP';
          } else {
            if (!isStrong) reason = 'Trend not strong';
            else if (!hasMomentum) reason = 'No momentum confirmation';
            else if (!hasCompression) reason = 'No compression';
            else if (!notBlocked) reason = 'No Trade Zone';
          }
          
          results.push({
            symbol,
            ltp: ltp.ltp || 0,
            trend,
            trendStrength,
            momentumConfirmed,
            compressionActive,
            noTradeZone,
            isQualified,
            reason,
          });
        } catch (e) {
          // Skip on error
        }
      }
      
      // Sort: Qualified first
      results.sort((a, b) => {
        if (a.isQualified !== b.isQualified) return a.isQualified ? -1 : 1;
        return 0;
      });
      
      setData(results);
      setLastUpdate(new Date());
    } catch (error) {
      // Handle silently
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData().finally(() => setLoading(false));
    
    // Auto refresh every 60 seconds for swing
    intervalRef.current = setInterval(fetchData, 60000);
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: SwingStockItem) => {
    router.push(`/detail?symbol=${item.symbol}&type=STOCK&source=SCANNER&mode=SWING`);
  }, [router]);

  const renderItem = useCallback(({ item }: { item: SwingStockItem }) => {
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
        {item.noTradeZone && (
          <View style={styles.blockedBanner}>
            <Ionicons name="ban" size={12} color={colors.error} />
            <Text style={styles.blockedText}>NO TRADE ZONE</Text>
          </View>
        )}
        
        <View style={styles.mainRow}>
          <View style={styles.symbolSection}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          {item.isQualified && (
            <View style={styles.qualifiedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            </View>
          )}
        </View>
        
        <View style={styles.indicatorRow}>
          <View style={styles.indicator}>
            <Ionicons 
              name={item.trendStrength === 'STRONG' ? 'checkmark-circle' : 'close-circle'} 
              size={14} 
              color={item.trendStrength === 'STRONG' ? colors.success : colors.textTertiary} 
            />
            <Text style={styles.indicatorText}>Strong Trend</Text>
          </View>
          <View style={styles.indicator}>
            <Ionicons 
              name={item.momentumConfirmed ? 'checkmark-circle' : 'close-circle'} 
              size={14} 
              color={item.momentumConfirmed ? colors.success : colors.textTertiary} 
            />
            <Text style={styles.indicatorText}>Momentum</Text>
          </View>
          <View style={styles.indicator}>
            <Ionicons 
              name={item.compressionActive ? 'checkmark-circle' : 'close-circle'} 
              size={14} 
              color={item.compressionActive ? colors.success : colors.textTertiary} 
            />
            <Text style={styles.indicatorText}>Compression</Text>
          </View>
        </View>
        
        <Text style={[
          styles.reasonText,
          item.isQualified && styles.reasonTextQualified
        ]}>
          {item.reason}
        </Text>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: SwingStockItem) => item.symbol, []);
  const qualifiedCount = data.filter(d => d.isQualified).length;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning swing setups...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {qualifiedCount} Structure Buildups
        </Text>
        {lastUpdate && (
          <Text style={styles.headerTime}>{lastUpdate.toLocaleTimeString()}</Text>
        )}
      </View>
      
      <View style={styles.filterInfo}>
        <Ionicons name="analytics" size={12} color={colors.textTertiary} />
        <Text style={styles.filterText}>
          Strong trend + Momentum confirmed + Compression active
        </Text>
      </View>
      
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No swing setups</Text>
            <Text style={styles.emptySubtitle}>Waiting for structure...</Text>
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
  itemCardQualified: { borderLeftColor: colors.warning, backgroundColor: colors.warningBg || colors.surface },
  itemCardBlocked: { borderLeftColor: colors.error, opacity: 0.7 },
  blockedBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.errorBg, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4, gap: spacing.xs, marginBottom: spacing.sm, alignSelf: 'flex-start' },
  blockedText: { ...typography.caption, color: colors.error, fontWeight: '700', fontSize: 10 },
  mainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  symbolSection: {},
  symbolText: { ...typography.h3, color: colors.textPrimary, fontWeight: '700' },
  ltpText: { ...typography.bodySmall, color: colors.textSecondary },
  qualifiedBadge: {},
  indicatorRow: { flexDirection: 'row', marginTop: spacing.md, gap: spacing.lg },
  indicator: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  indicatorText: { ...typography.caption, color: colors.textSecondary, fontSize: 10 },
  reasonText: { ...typography.caption, color: colors.textTertiary, marginTop: spacing.sm },
  reasonTextQualified: { color: colors.warning, fontWeight: '700' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptySubtitle: { ...typography.body, color: colors.textSecondary },
  emptyList: { flex: 1 },
});

export default React.memo(SwingStocksTab);
