// ==========================================
// SWING OPTIONS TAB
// Backend Aligned Scanner
// RULE: expiryDays > 7 AND explosionScore >= 40
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { apiService } from '../../../services/api.service';
import { useRenderCounter } from '../../../utils/performance';

const OPTION_INDICES = ['NIFTY', 'BANKNIFTY'];

interface SwingOptionItem {
  symbol: string;
  strike: number;
  optionType: 'CE' | 'PE';
  ltp: number;
  explosionScore: number;
  daysToExpiry: number;
  oiChangePct: number;
  isQualified: boolean;
}

const SwingOptionsTab: React.FC = () => {
  const renderCount = useRenderCounter('SwingOptionsTab', 5);
  const router = useRouter();
  
  const [data, setData] = useState<SwingOptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const results: SwingOptionItem[] = [];
      
      for (const symbol of OPTION_INDICES) {
        const chainData = await apiService.getOptionChain(symbol);
        if (!chainData || !chainData.status || !chainData.chain) continue;
        
        const spot = chainData.spot || 0;
        const atmStrike = chainData.atmStrike ? chainData.atmStrike / 100 : spot;
        const expiry = chainData.expiry;
        
        // Calculate days to expiry
        let daysToExpiry = 30;
        if (expiry) {
          try {
            daysToExpiry = Math.max(0, Math.floor((new Date(expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          } catch (e) {}
        }
        
        // Skip if expiry too soon (< 7 days for swing)
        if (daysToExpiry < 7) continue;
        
        const strikes = Object.keys(chainData.chain)
          .map(k => parseInt(k) / 100)
          .filter(s => Math.abs(s - atmStrike) <= 500)
          .slice(0, 11);
        
        for (const strike of strikes) {
          const strikeData = chainData.chain[strike * 100];
          if (!strikeData) continue;
          
          for (const optionType of ['CE', 'PE'] as const) {
            const optData = strikeData[optionType];
            if (!optData) continue;
            
            const ltp = optData.ltp || 0;
            const oi = optData.oi || 0;
            const oiChange = optData.oiChange || 0;
            const volume = optData.volume || 0;
            
            if (ltp > 200) continue; // Skip high premium for swing
            
            try {
              const explosion = await apiService.post('/strike/explosion', {
                symbol, strike, optionType, ltp, oi, oiChange, volume, spot, atmStrike, expiry,
              });
              
              // Swing criteria: expiry > 7 days AND score >= 40
              if (explosion && explosion.status && explosion.explosionScore >= 40 && daysToExpiry >= 7) {
                results.push({
                  symbol,
                  strike,
                  optionType,
                  ltp,
                  explosionScore: explosion.explosionScore,
                  daysToExpiry,
                  oiChangePct: explosion.oiChangePct || 0,
                  isQualified: true,
                });
              }
            } catch (e) {}
          }
        }
      }
      
      results.sort((a, b) => b.explosionScore - a.explosionScore);
      setData(results);
      setLastUpdate(new Date());
    } catch (error) {}
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData().finally(() => setLoading(false));
    intervalRef.current = setInterval(fetchData, 60000); // 60s for swing
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: SwingOptionItem) => {
    router.push(`/detail?symbol=${item.symbol}&strike=${item.strike}&optionType=${item.optionType}&type=OPTION&source=SCANNER&mode=SWING`);
  }, [router]);

  const renderItem = useCallback(({ item }: { item: SwingOptionItem }) => {
    const isCall = item.optionType === 'CE';
    
    return (
      <TouchableOpacity 
        style={styles.itemCard}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.mainRow}>
          <View style={styles.scoreContainer}>
            <Text style={styles.scoreText}>{item.explosionScore}</Text>
            <Text style={styles.scoreLabel}>Score</Text>
          </View>
          
          <View style={styles.strikeSection}>
            <Text style={styles.strikeText}>
              {item.symbol} {item.strike} {item.optionType}
            </Text>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          <View style={[
            styles.typeBadge,
            isCall ? styles.typeBadgeCall : styles.typeBadgePut
          ]}>
            <Text style={[styles.typeBadgeText, { color: isCall ? colors.success : colors.error }]}>
              {item.optionType}
            </Text>
          </View>
        </View>
        
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar" size={12} color={colors.textTertiary} />
            <Text style={styles.infoText}>{item.daysToExpiry} days</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="analytics" size={12} color={colors.textTertiary} />
            <Text style={[
              styles.infoText,
              { color: item.oiChangePct >= 0 ? colors.success : colors.error }
            ]}>
              OI {item.oiChangePct >= 0 ? '+' : ''}{item.oiChangePct.toFixed(1)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: SwingOptionItem) => 
    `${item.symbol}-${item.strike}-${item.optionType}`, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning swing options...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{data.length} Swing Setups</Text>
        {lastUpdate && <Text style={styles.headerTime}>{lastUpdate.toLocaleTimeString()}</Text>}
      </View>
      
      <View style={styles.filterInfo}>
        <Ionicons name="time" size={12} color={colors.textTertiary} />
        <Text style={styles.filterText}>Expiry &gt; 7 days | Score ≥ 40 | OI supportive</Text>
      </View>
      
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="time" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No swing options</Text>
            <Text style={styles.emptySubtitle}>Looking for &gt;7 day expiry setups</Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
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
  itemCard: { backgroundColor: colors.surface, marginHorizontal: spacing.md, marginTop: spacing.sm, padding: spacing.md, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: colors.warning },
  mainRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  scoreContainer: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.warningBg || colors.surfaceElevated, justifyContent: 'center', alignItems: 'center' },
  scoreText: { ...typography.h3, color: colors.warning, fontWeight: '700' },
  scoreLabel: { ...typography.caption, color: colors.textTertiary, fontSize: 8 },
  strikeSection: { flex: 1 },
  strikeText: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  ltpText: { ...typography.caption, color: colors.textSecondary },
  typeBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 8 },
  typeBadgeCall: { backgroundColor: colors.successBg || '#0D2818' },
  typeBadgePut: { backgroundColor: colors.errorBg || '#2D1414' },
  typeBadgeText: { ...typography.bodySmall, fontWeight: '700' },
  infoRow: { flexDirection: 'row', marginTop: spacing.md, gap: spacing.lg },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  infoText: { ...typography.caption, color: colors.textSecondary },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptySubtitle: { ...typography.body, color: colors.textSecondary },
  emptyList: { flex: 1 },
});

export default React.memo(SwingOptionsTab);
