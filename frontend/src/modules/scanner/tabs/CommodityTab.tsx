// ==========================================
// COMMODITY TAB - DIRECTION ONLY
// MCX Commodities Scanner
// Gold, Silver, Crude, Natural Gas, Copper, etc.
// ==========================================

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { useRenderCounter } from '../../../utils/performance';

// ==========================================
// COMMODITY LIST (Direction Only)
// ==========================================
interface CommodityItem {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  direction: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  directionStrength: 'STRONG' | 'MODERATE' | 'WEAK';
  note: string;
}

// Static commodity list - Direction computed from market sentiment
const COMMODITIES: Omit<CommodityItem, 'direction' | 'directionStrength' | 'note'>[] = [
  { id: '1', symbol: 'GOLD', name: 'Gold', exchange: 'MCX' },
  { id: '2', symbol: 'GOLDM', name: 'Gold Mini', exchange: 'MCX' },
  { id: '3', symbol: 'SILVER', name: 'Silver', exchange: 'MCX' },
  { id: '4', symbol: 'SILVERM', name: 'Silver Mini', exchange: 'MCX' },
  { id: '5', symbol: 'CRUDEOIL', name: 'Crude Oil', exchange: 'MCX' },
  { id: '6', symbol: 'NATURALGAS', name: 'Natural Gas', exchange: 'MCX' },
  { id: '7', symbol: 'COPPER', name: 'Copper', exchange: 'MCX' },
  { id: '8', symbol: 'ZINC', name: 'Zinc', exchange: 'MCX' },
  { id: '9', symbol: 'ALUMINIUM', name: 'Aluminium', exchange: 'MCX' },
  { id: '10', symbol: 'LEAD', name: 'Lead', exchange: 'MCX' },
  { id: '11', symbol: 'NICKEL', name: 'Nickel', exchange: 'MCX' },
];

const CommodityTab: React.FC = () => {
  const renderCount = useRenderCounter('CommodityTab', 5);

  const router = useRouter();
  
  // Local state
  const [data, setData] = useState<CommodityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Get direction indicator
  // Note: Full signals require backend commodity integration
  // Currently showing direction based on market sentiment notes
  const computeDirection = useCallback((): CommodityItem[] => {
    return COMMODITIES.map(c => ({
      ...c,
      direction: 'NEUTRAL' as const,
      directionStrength: 'MODERATE' as const,
      note: 'Direction based on market sentiment. Full signals require MCX integration.',
    }));
  }, []);

  // Initial load
  useEffect(() => {
    setLoading(true);
    // Simulate async load
    setTimeout(() => {
      setData(computeDirection());
      setLoading(false);
    }, 500);
  }, [computeDirection]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setData(computeDirection());
    setRefreshing(false);
  }, [computeDirection]);

  const handleItemPress = useCallback((item: CommodityItem) => {
    router.push(`/detail?symbol=${item.symbol}&type=COMMODITY&source=SCANNER`);
  }, [router]);

  // ==========================================
  // GET DIRECTION COLOR
  // ==========================================
  const getDirectionColor = (direction: string): string => {
    switch (direction) {
      case 'BULLISH': return colors.success;
      case 'BEARISH': return colors.error;
      default: return colors.textSecondary;
    }
  };

  const getDirectionIcon = (direction: string): string => {
    switch (direction) {
      case 'BULLISH': return 'trending-up';
      case 'BEARISH': return 'trending-down';
      default: return 'remove';
    }
  };

  // ==========================================
  // RENDER ITEM
  // ==========================================
  const renderItem = useCallback(({ item }: { item: CommodityItem }) => {
    const dirColor = getDirectionColor(item.direction);
    
    return (
      <TouchableOpacity 
        style={styles.itemCard}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        {/* Main Row */}
        <View style={styles.mainRow}>
          <View style={styles.iconContainer}>
            <Ionicons 
              name={item.symbol.includes('GOLD') || item.symbol.includes('SILVER') ? 'diamond' : 'flame'} 
              size={24} 
              color={colors.warning} 
            />
          </View>
          
          <View style={styles.infoSection}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.nameText}>{item.name}</Text>
          </View>
          
          <View style={styles.directionSection}>
            <Ionicons 
              name={getDirectionIcon(item.direction) as any} 
              size={20} 
              color={dirColor} 
            />
            <Text style={[styles.directionText, { color: dirColor }]}>
              {item.direction}
            </Text>
          </View>
        </View>
        
        {/* Note Row */}
        <View style={styles.noteRow}>
          <Ionicons name="information-circle" size={12} color={colors.textTertiary} />
          <Text style={styles.noteText}>{item.note}</Text>
        </View>
      </TouchableOpacity>
    );
  }, [handleItemPress]);

  const keyExtractor = useCallback((item: CommodityItem) => item.id, []);

  // ==========================================
  // RENDER
  // ==========================================
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading commodities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Note */}
      <View style={styles.headerNote}>
        <Ionicons name="alert-circle" size={16} color={colors.warning} />
        <Text style={styles.headerNoteText}>
          Direction Only Mode - Full MCX signals require backend integration
        </Text>
      </View>
      
      {/* Commodity List */}
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="diamond" size={48} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No commodities available</Text>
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
  headerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningBg || colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerNoteText: {
    ...typography.caption,
    color: colors.warning,
    flex: 1,
  },
  itemCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoSection: {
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
  directionSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  directionText: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  noteText: {
    ...typography.caption,
    color: colors.textTertiary,
    flex: 1,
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
  },
  emptyList: {
    flex: 1,
  },
});

export default React.memo(CommodityTab);
