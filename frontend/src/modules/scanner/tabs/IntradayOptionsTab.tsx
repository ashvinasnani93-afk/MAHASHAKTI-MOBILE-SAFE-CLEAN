// ==========================================
// INTRADAY OPTIONS TAB - EXPLOSION SCANNER
// Backend Aligned - Uses /api/strike/explosion
// RULE: Show only if explosionScore >= 50
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { apiService } from '../../../services/api.service';
import { useRenderCounter } from '../../../utils/performance';

// Indices for option scanning
const OPTION_INDICES = ['NIFTY', 'BANKNIFTY'];

interface ExplosionItem {
  symbol: string;
  strike: number;
  optionType: 'CE' | 'PE';
  ltp: number;
  explosionScore: number;
  isExplosive: boolean;
  explosionType: string;
  confidenceTag: string;
  oiChangePct: number;
  daysToExpiry: number;
  premiumCompressed: boolean;
}

const IntradayOptionsTab: React.FC = () => {
  const renderCount = useRenderCounter('IntradayOptionsTab', 5);
  const router = useRouter();
  
  const [data, setData] = useState<ExplosionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const results: ExplosionItem[] = [];
      
      for (const symbol of OPTION_INDICES) {
        // Get option chain
        const chainData = await apiService.getOptionChain(symbol);
        if (!chainData || !chainData.status || !chainData.chain) continue;
        
        const spot = chainData.spot || 0;
        const atmStrike = chainData.atmStrike ? chainData.atmStrike / 100 : spot;
        const expiry = chainData.expiry;
        
        // ATM ± 5 strikes only
        const strikes = Object.keys(chainData.chain)
          .map(k => parseInt(k) / 100)
          .filter(s => Math.abs(s - atmStrike) <= 500) // ±500 points
          .slice(0, 11); // Max 11 strikes
        
        for (const strike of strikes) {
          const strikeData = chainData.chain[strike * 100];
          if (!strikeData) continue;
          
          // Check both CE and PE
          for (const optionType of ['CE', 'PE'] as const) {
            const optData = strikeData[optionType];
            if (!optData) continue;
            
            const ltp = optData.ltp || 0;
            const oi = optData.oi || 0;
            const oiChange = optData.oiChange || 0;
            const volume = optData.volume || 0;
            
            // Skip if premium too high for explosion
            if (ltp > 100) continue;
            
            // Call explosion engine
            try {
              const explosion = await apiService.post('/strike/explosion', {
                symbol,
                strike,
                optionType,
                ltp,
                oi,
                oiChange,
                volume,
                spot,
                atmStrike,
                expiry,
              });
              
              if (explosion && explosion.status && explosion.explosionScore >= 50) {
                results.push({
                  symbol,
                  strike,
                  optionType,
                  ltp,
                  explosionScore: explosion.explosionScore,
                  isExplosive: explosion.isExplosive,
                  explosionType: explosion.explosionType || 'NONE',
                  confidenceTag: explosion.confidenceTag || 'LOW',
                  oiChangePct: explosion.oiChangePct || 0,
                  daysToExpiry: explosion.daysToExpiry || 0,
                  premiumCompressed: ltp <= 50,
                });
              }
            } catch (e) {
              // Skip on error
            }
          }
        }
      }
      
      // Sort by explosion score descending
      results.sort((a, b) => b.explosionScore - a.explosionScore);
      
      setData(results);
      setLastUpdate(new Date());
    } catch (error) {
      // Handle error silently
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData().finally(() => setLoading(false));
    
    // Auto refresh every 25 seconds (lightweight monitor)
    intervalRef.current = setInterval(fetchData, 25000);
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleItemPress = useCallback((item: ExplosionItem) => {
    router.push(`/detail?symbol=${item.symbol}&strike=${item.strike}&optionType=${item.optionType}&type=OPTION&source=SCANNER`);
  }, [router]);

  // Badge based on score
  const getExplosionBadge = (score: number): { icon: string; color: string } => {
    if (score >= 80) return { icon: '💣', color: colors.error };
    if (score >= 65) return { icon: '⚡', color: colors.warning };
    return { icon: '🔥', color: colors.primary };
  };

  const renderItem = useCallback(({ item }: { item: ExplosionItem }) => {
    const badge = getExplosionBadge(item.explosionScore);
    const isCall = item.optionType === 'CE';
    
    return (
      <TouchableOpacity 
        style={styles.itemCard}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.mainRow}>
          {/* Badge */}
          <View style={[styles.badgeContainer, { backgroundColor: badge.color + '20' }]}>
            <Text style={styles.badgeIcon}>{badge.icon}</Text>
            <Text style={[styles.badgeScore, { color: badge.color }]}>
              {item.explosionScore}
            </Text>
          </View>
          
          {/* Strike Info */}
          <View style={styles.strikeSection}>
            <Text style={styles.strikeText}>
              {item.symbol} {item.strike} {item.optionType}
            </Text>
            <Text style={styles.ltpText}>₹{item.ltp.toFixed(2)}</Text>
          </View>
          
          {/* Type Badge */}
          <View style={[
            styles.typeBadge,
            isCall ? styles.typeBadgeCall : styles.typeBadgePut
          ]}>
            <Text style={[
              styles.typeBadgeText,
              { color: isCall ? colors.success : colors.error }
            ]}>
              {item.optionType}
            </Text>
          </View>
        </View>
        
        {/* Info Row */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Type</Text>
            <Text style={styles.infoValue}>{item.explosionType}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Confidence</Text>
            <Text style={[
              styles.infoValue,
              item.confidenceTag === 'HIGH' && { color: colors.success },
              item.confidenceTag === 'MEDIUM' && { color: colors.warning },
            ]}>
              {item.confidenceTag}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>OI Δ</Text>
            <Text style={[
              styles.infoValue,
              { color: item.oiChangePct >= 0 ? colors.success : colors.error }
            ]}>
              {item.oiChangePct >= 0 ? '+' : ''}{item.oiChangePct.toFixed(1)}%
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Expiry</Text>
            <Text style={[
              styles.infoValue,
              item.daysToExpiry <= 2 && { color: colors.warning }
            ]}>
              {item.daysToExpiry}d
            </Text>
          </View>
        </View>
        
        {/* Tags */}
        <View style={styles.tagRow}>
          {item.premiumCompressed && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>LOW PREMIUM</Text>
            </View>
          )}
          {item.daysToExpiry <= 2 && (
            <View style={[styles.tag, { backgroundColor: colors.warningBg }]}>
              <Text style={[styles.tagText, { color: colors.warning }]}>GAMMA PLAY</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: ExplosionItem) => 
    `${item.symbol}-${item.strike}-${item.optionType}`, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Scanning for explosions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="flame" size={18} color={colors.warning} />
          <Text style={styles.headerTitle}>
            {data.length} Explosive Strikes
          </Text>
        </View>
        {lastUpdate && (
          <Text style={styles.headerTime}>
            {lastUpdate.toLocaleTimeString()}
          </Text>
        )}
      </View>
      
      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <Text>🔥</Text>
          <Text style={styles.legendText}>50-65</Text>
        </View>
        <View style={styles.legendItem}>
          <Text>⚡</Text>
          <Text style={styles.legendText}>65-80</Text>
        </View>
        <View style={styles.legendItem}>
          <Text>💣</Text>
          <Text style={styles.legendText}>80+</Text>
        </View>
      </View>
      
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="flash-off" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No explosions detected</Text>
            <Text style={styles.emptySubtitle}>Score ≥ 50 required</Text>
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerTitle: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  headerTime: { ...typography.caption, color: colors.textTertiary },
  legend: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xs, backgroundColor: colors.surfaceElevated, gap: spacing.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendText: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  itemCard: { backgroundColor: colors.surface, marginHorizontal: spacing.md, marginTop: spacing.sm, padding: spacing.md, borderRadius: 12 },
  mainRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badgeContainer: { width: 56, height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  badgeIcon: { fontSize: 20 },
  badgeScore: { ...typography.caption, fontWeight: '700' },
  strikeSection: { flex: 1 },
  strikeText: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  ltpText: { ...typography.caption, color: colors.textSecondary },
  typeBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 8 },
  typeBadgeCall: { backgroundColor: colors.successBg || '#0D2818' },
  typeBadgePut: { backgroundColor: colors.errorBg || '#2D1414' },
  typeBadgeText: { ...typography.bodySmall, fontWeight: '700' },
  infoRow: { flexDirection: 'row', marginTop: spacing.md, justifyContent: 'space-between' },
  infoItem: { alignItems: 'center' },
  infoLabel: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  infoValue: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  tagRow: { flexDirection: 'row', marginTop: spacing.sm, gap: spacing.sm },
  tag: { backgroundColor: colors.primaryBg, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4 },
  tagText: { ...typography.caption, color: colors.primary, fontWeight: '600', fontSize: 10 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptySubtitle: { ...typography.body, color: colors.textSecondary },
  emptyList: { flex: 1 },
});

export default React.memo(IntradayOptionsTab);
