// ==========================================
// TRADES SCREEN (Capital Control Hub)
// Exit Engine Integration
// Discipline-first virtual trading
// ==========================================

import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Pressable,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../src/theme/colors';
import {
  usePaperTradeStore,
  useLTPUpdater,
  PLSummary,
  PositionCard,
  TradeEntryModal,
  DisciplineAlertBanner,
  PaperTrade,
  TradeEntryForm,
} from '../src/modules/paperTrade';
import { useShallow } from 'zustand/shallow';

// Render counter for performance monitoring
let renderCount = 0;

export default function TradesScreen() {
  renderCount++;
  console.log(`[Trades] Render #${renderCount}`);

  // Local state
  const [isModalVisible, setModalVisible] = useState(false);
  const [isRefreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'OPEN' | 'CLOSED'>('OPEN');
  
  // Zustand store with shallow comparison
  const { trades, addTrade, closeTrade, exitTrade, getSummary, getDisciplineAlerts, totalCapital } = usePaperTradeStore(
    useShallow((state) => ({
      trades: state.trades,
      addTrade: state.addTrade,
      closeTrade: state.closeTrade,
      exitTrade: state.exitTrade,
      getSummary: state.getSummary,
      getDisciplineAlerts: state.getDisciplineAlerts,
      totalCapital: state.totalCapital,
    }))
  );
  
  // LTP Updater hook
  const { startUpdates, stopUpdates, fetchLTPs } = useLTPUpdater();
  
  // Track if updates started
  const updatesStartedRef = useRef(false);
  
  // Start LTP updates when screen mounts
  useEffect(() => {
    if (!updatesStartedRef.current) {
      updatesStartedRef.current = true;
      startUpdates();
    }
    
    return () => {
      stopUpdates();
    };
  }, [startUpdates, stopUpdates]);
  
  // Get summary and alerts
  const summary = getSummary();
  const disciplineAlerts = useMemo(() => getDisciplineAlerts(), [trades, getDisciplineAlerts]);
  
  // Filter trades based on active tab
  const displayedTrades = activeTab === 'OPEN'
    ? trades.filter(t => t.status !== 'CLOSED')
    : trades.filter(t => t.status === 'CLOSED');
  
  // Handle add trade
  const handleAddTrade = useCallback((form: TradeEntryForm) => {
    const result = addTrade(form);
    if (result.success) {
      // Trigger LTP fetch for new position
      setTimeout(fetchLTPs, 500);
    }
    return result;
  }, [addTrade, fetchLTPs]);
  
  // Handle partial exit (50%)
  const handlePartialExit = useCallback((trade: PaperTrade) => {
    const exitQty = Math.ceil(trade.currentQuantity / 2);
    Alert.alert(
      'Partial Exit',
      `Exit ${exitQty} qty of ${trade.symbol} at ₹${trade.currentLTP.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Exit 50%', 
          onPress: () => exitTrade(trade.id, exitQty, trade.currentLTP),
          style: 'destructive',
        },
      ]
    );
  }, [exitTrade]);
  
  // Handle full exit
  const handleFullExit = useCallback((trade: PaperTrade) => {
    Alert.alert(
      'Full Exit',
      `Close ${trade.symbol} at ₹${trade.currentLTP.toFixed(2)}?\nP&L: ${trade.pnl >= 0 ? '+' : ''}₹${trade.pnl.toFixed(2)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Close Position', 
          onPress: () => closeTrade(trade.id, trade.currentLTP),
          style: 'destructive',
        },
      ]
    );
  }, [closeTrade]);
  
  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchLTPs();
    setRefreshing(false);
  }, [fetchLTPs]);
  
  // Render position card
  const renderPosition = useCallback(({ item }: { item: PaperTrade }) => (
    <PositionCard
      trade={item}
      onPartialExit={handlePartialExit}
      onFullExit={handleFullExit}
    />
  ), [handlePartialExit, handleFullExit]);
  
  // Key extractor
  const keyExtractor = useCallback((item: PaperTrade) => item.id, []);
  
  // getItemLayout for FlatList optimization
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: 180, // Approximate item height
    offset: 180 * index,
    index,
  }), []);
  
  // Empty state
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons 
        name={activeTab === 'OPEN' ? 'wallet-outline' : 'checkmark-done-circle-outline'} 
        size={48} 
        color={colors.textSecondary} 
      />
      <Text style={styles.emptyTitle}>
        {activeTab === 'OPEN' ? 'No Open Positions' : 'No Closed Trades'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'OPEN' 
          ? 'Tap + to add your first paper trade' 
          : 'Your closed trades will appear here'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Trades</Text>
        <Text style={styles.headerSubtitle}>Capital Control Hub</Text>
      </View>
      
      {/* Discipline Alert Banner - Shows critical warnings */}
      <DisciplineAlertBanner alerts={disciplineAlerts} />
      
      {/* P&L Summary */}
      <PLSummary summary={summary} />
      
      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'OPEN' && styles.tabActive]}
          onPress={() => setActiveTab('OPEN')}
        >
          <Text style={[styles.tabText, activeTab === 'OPEN' && styles.tabTextActive]}>
            Open ({trades.filter(t => t.status !== 'CLOSED').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'CLOSED' && styles.tabActive]}
          onPress={() => setActiveTab('CLOSED')}
        >
          <Text style={[styles.tabText, activeTab === 'CLOSED' && styles.tabTextActive]}>
            Closed ({trades.filter(t => t.status === 'CLOSED').length})
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Positions List */}
      <FlatList
        data={displayedTrades}
        renderItem={renderPosition}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
      
      {/* Add Trade FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={28} color={colors.textPrimary} />
      </Pressable>
      
      {/* Trade Entry Modal */}
      <TradeEntryModal
        visible={isModalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleAddTrade}
        availableCapital={summary.freeCapital}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  listContent: {
    paddingVertical: spacing.sm,
    paddingBottom: 100, // Space for FAB
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyTitle: {
    ...typography.body,
    color: colors.textPrimary,
    marginTop: spacing.md,
    fontWeight: '600',
  },
  emptySubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
