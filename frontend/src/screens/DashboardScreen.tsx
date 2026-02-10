// ==========================================
// DASHBOARD SCREEN - COMPLETE REWRITE
// Universal Search + Live Data + High-Impact Alerts
// ==========================================

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Keyboard,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useMarketConnection, useMultipleLTP, useGlobalAlerts } from '../hooks/useMarketData';
import { AlertData, LTPUpdate } from '../services/market.service';
import ErrorBanner from '../components/ErrorBanner';
import { useRenderCounter } from '../utils/performance';

// ==========================================
// INSTRUMENT MASTER LIST (Local - No backend search endpoint)
// ==========================================
const INSTRUMENT_LIST = [
  // Indices
  { symbol: 'NIFTY', name: 'Nifty 50', type: 'INDEX', category: 'Index' },
  { symbol: 'BANKNIFTY', name: 'Bank Nifty', type: 'INDEX', category: 'Index' },
  { symbol: 'FINNIFTY', name: 'Fin Nifty', type: 'INDEX', category: 'Index' },
  { symbol: 'MIDCPNIFTY', name: 'Midcap Nifty', type: 'INDEX', category: 'Index' },
  // Top Stocks
  { symbol: 'RELIANCE', name: 'Reliance Industries', type: 'STOCK', category: 'Stock' },
  { symbol: 'TCS', name: 'Tata Consultancy', type: 'STOCK', category: 'Stock' },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', type: 'STOCK', category: 'Stock' },
  { symbol: 'INFY', name: 'Infosys', type: 'STOCK', category: 'Stock' },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', type: 'STOCK', category: 'Stock' },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', type: 'STOCK', category: 'Stock' },
  { symbol: 'SBIN', name: 'State Bank of India', type: 'STOCK', category: 'Stock' },
  { symbol: 'ITC', name: 'ITC Limited', type: 'STOCK', category: 'Stock' },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', type: 'STOCK', category: 'Stock' },
  { symbol: 'LT', name: 'Larsen & Toubro', type: 'STOCK', category: 'Stock' },
  { symbol: 'AXISBANK', name: 'Axis Bank', type: 'STOCK', category: 'Stock' },
  { symbol: 'WIPRO', name: 'Wipro', type: 'STOCK', category: 'Stock' },
  { symbol: 'TATAMOTORS', name: 'Tata Motors', type: 'STOCK', category: 'Stock' },
  { symbol: 'TATASTEEL', name: 'Tata Steel', type: 'STOCK', category: 'Stock' },
  { symbol: 'MARUTI', name: 'Maruti Suzuki', type: 'STOCK', category: 'Stock' },
  // Commodities (Direction only - backend support pending)
  { symbol: 'GOLD', name: 'Gold', type: 'COMMODITY', category: 'Commodity' },
  { symbol: 'SILVER', name: 'Silver', type: 'COMMODITY', category: 'Commodity' },
  { symbol: 'CRUDEOIL', name: 'Crude Oil', type: 'COMMODITY', category: 'Commodity' },
  { symbol: 'NATURALGAS', name: 'Natural Gas', type: 'COMMODITY', category: 'Commodity' },
];

// Index symbols for live data
const INDEX_SYMBOLS = ['NIFTY', 'BANKNIFTY', 'FINNIFTY'];

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function DashboardScreen() {
  const renderCount = useRenderCounter('DashboardScreen', 5);
  
  const router = useRouter();
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  
  // Market connection
  const { isConnected, status } = useMarketConnection();
  
  // Live LTP for indices
  const { ltpData: indexLTP, loading: indexLoading } = useMultipleLTP(INDEX_SYMBOLS);
  
  // Global alerts
  const handleAlert = useCallback((alert: AlertData) => {
    setAlertBanner(alert.message);
    setTimeout(() => setAlertBanner(null), 5000);
  }, []);
  
  useGlobalAlerts(handleAlert);

  // ==========================================
  // SEARCH LOGIC
  // ==========================================
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    
    const query = searchQuery.toLowerCase();
    return INSTRUMENT_LIST.filter(item => 
      item.symbol.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query)
    ).slice(0, 10); // Limit to 10 results
  }, [searchQuery]);

  const handleSearchFocus = useCallback(() => {
    setShowSearchResults(true);
  }, []);

  const handleSearchBlur = useCallback(() => {
    // Delay to allow tap on result
    setTimeout(() => setShowSearchResults(false), 200);
  }, []);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    setShowSearchResults(false);
    Keyboard.dismiss();
  }, []);

  const handleResultPress = useCallback((item: typeof INSTRUMENT_LIST[0]) => {
    setShowSearchResults(false);
    setSearchQuery('');
    Keyboard.dismiss();
    
    // Navigate to detail screen
    router.push(`/detail?symbol=${item.symbol}&type=${item.type}&source=DASHBOARD`);
  }, [router]);

  // ==========================================
  // INDEX CARD PRESS
  // ==========================================
  const handleIndexPress = useCallback((symbol: string) => {
    router.push(`/detail?symbol=${symbol}&type=INDEX&source=DASHBOARD`);
  }, [router]);

  // ==========================================
  // RENDER INDEX CARD
  // ==========================================
  const renderIndexCard = useCallback((symbol: string) => {
    const data = indexLTP.get(symbol);
    const isPositive = (data?.changePercent || 0) >= 0;
    
    return (
      <TouchableOpacity 
        key={symbol}
        style={styles.indexCard}
        onPress={() => handleIndexPress(symbol)}
        activeOpacity={0.7}
      >
        <View style={styles.indexHeader}>
          <Text style={styles.indexSymbol}>{symbol}</Text>
          {data && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          )}
        </View>
        
        {data ? (
          <>
            <Text style={styles.indexLTP}>₹{data.ltp.toFixed(2)}</Text>
            <View style={styles.indexChangeRow}>
              <Text style={[styles.indexChange, { color: isPositive ? colors.success : colors.error }]}>
                {isPositive ? '+' : ''}{(data.change || 0).toFixed(2)}
              </Text>
              <Text style={[styles.indexPercent, { color: isPositive ? colors.success : colors.error }]}>
                ({isPositive ? '+' : ''}{(data.changePercent || 0).toFixed(2)}%)
              </Text>
            </View>
          </>
        ) : (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: spacing.sm }} />
        )}
      </TouchableOpacity>
    );
  }, [indexLTP, handleIndexPress]);

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <View style={styles.container}>
      {/* Connection Status */}
      <View style={[styles.statusBar, isConnected ? styles.statusConnected : styles.statusDisconnected]}>
        <View style={[styles.statusDot, isConnected ? styles.dotConnected : styles.dotDisconnected]} />
        <Text style={styles.statusText}>
          {isConnected ? '🟢 LIVE' : '🔴 CONNECTING...'}
        </Text>
        <Text style={styles.statusSubtext}>
          {status.ltpSubscriptions} symbols tracked
        </Text>
      </View>

      {/* Alert Banner */}
      {alertBanner && (
        <TouchableOpacity 
          style={styles.alertBanner}
          onPress={() => setAlertBanner(null)}
        >
          <Ionicons name="flash" size={18} color={colors.textPrimary} />
          <Text style={styles.alertText}>{alertBanner}</Text>
          <Ionicons name="close" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      )}

      {/* ==========================================
          UNIVERSAL SEARCH BAR
      ========================================== */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search stocks, indices, options..."
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleSearchClear}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.voiceButton}>
            <Ionicons name="mic-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        
        {/* Search Results Dropdown */}
        {showSearchResults && searchResults.length > 0 && (
          <View style={styles.searchResults}>
            {searchResults.map((item) => (
              <TouchableOpacity
                key={item.symbol}
                style={styles.searchResultItem}
                onPress={() => handleResultPress(item)}
              >
                <View style={styles.searchResultLeft}>
                  <Text style={styles.searchResultSymbol}>{item.symbol}</Text>
                  <Text style={styles.searchResultName}>{item.name}</Text>
                </View>
                <View style={[
                  styles.searchResultCategory,
                  { backgroundColor: item.type === 'INDEX' ? colors.primaryBg : 
                                     item.type === 'COMMODITY' ? colors.warningBg : colors.successBg }
                ]}>
                  <Text style={[
                    styles.searchResultCategoryText,
                    { color: item.type === 'INDEX' ? colors.primary : 
                             item.type === 'COMMODITY' ? colors.warning : colors.success }
                  ]}>
                    {item.category}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        {showSearchResults && searchQuery.length > 0 && searchResults.length === 0 && (
          <View style={styles.searchResults}>
            <View style={styles.noResults}>
              <Ionicons name="search" size={24} color={colors.textTertiary} />
              <Text style={styles.noResultsText}>No results found</Text>
            </View>
          </View>
        )}
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ==========================================
            LIVE INDICES
        ========================================== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Live Indices</Text>
            <TouchableOpacity onPress={() => router.push('/signals')}>
              <Text style={styles.sectionAction}>View Signals →</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.indicesGrid}>
            {INDEX_SYMBOLS.map(renderIndexCard)}
          </View>
        </View>

        {/* ==========================================
            QUICK SIGNAL SNAPSHOT
        ========================================== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Quick Signals</Text>
            <TouchableOpacity onPress={() => router.push('/signals')}>
              <Text style={styles.sectionAction}>Full Analysis →</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.quickSignalCard}
            onPress={() => router.push('/signals')}
          >
            <View style={styles.quickSignalRow}>
              <Ionicons name="analytics" size={24} color={colors.primary} />
              <View style={styles.quickSignalText}>
                <Text style={styles.quickSignalTitle}>Intelligence Engine</Text>
                <Text style={styles.quickSignalSubtitle}>Tap for full signal analysis with Entry/SL/Target</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SCANNER RADAR
        ========================================== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Explosive Move Radar</Text>
            <TouchableOpacity onPress={() => router.push('/scanner')}>
              <Text style={styles.sectionAction}>Full Scanner →</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.radarCard}
            onPress={() => router.push('/scanner')}
          >
            <View style={styles.radarHeader}>
              <Ionicons name="flame" size={24} color={colors.warning} />
              <Text style={styles.radarTitle}>Option Blast Scanner</Text>
            </View>
            <Text style={styles.radarDescription}>
              Detect low-premium options with explosive potential (5x-10x moves)
            </Text>
            <View style={styles.radarTags}>
              <View style={styles.radarTag}>
                <Text style={styles.radarTagText}>⚡ OI Spike</Text>
              </View>
              <View style={styles.radarTag}>
                <Text style={styles.radarTagText}>📊 Volume Surge</Text>
              </View>
              <View style={styles.radarTag}>
                <Text style={styles.radarTagText}>🚀 Gamma Moves</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* ==========================================
            COMMODITIES (Coming Soon)
        ========================================== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Commodities</Text>
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonText}>Direction Only</Text>
            </View>
          </View>
          
          <View style={styles.commodityGrid}>
            {['GOLD', 'SILVER', 'CRUDEOIL', 'NATURALGAS'].map((commodity) => (
              <TouchableOpacity 
                key={commodity}
                style={styles.commodityCard}
                onPress={() => router.push(`/detail?symbol=${commodity}&type=COMMODITY&source=DASHBOARD`)}
              >
                <Ionicons 
                  name={commodity === 'GOLD' || commodity === 'SILVER' ? 'diamond' : 'flame'} 
                  size={20} 
                  color={colors.warning} 
                />
                <Text style={styles.commodityName}>{commodity}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ==========================================
            PERFORMANCE TRACKER
        ========================================== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Performance Tracker</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.performanceCard}
            onPress={() => router.push('/trades')}
          >
            <View style={styles.performanceRow}>
              <Ionicons name="stats-chart" size={24} color={colors.success} />
              <View style={styles.performanceText}>
                <Text style={styles.performanceTitle}>Signal History & Analytics</Text>
                <Text style={styles.performanceSubtitle}>Win/Loss, Avg RR, Drawdown context</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bottom padding */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  statusConnected: {
    backgroundColor: colors.successBg,
  },
  statusDisconnected: {
    backgroundColor: colors.errorBg,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotConnected: {
    backgroundColor: colors.success,
  },
  dotDisconnected: {
    backgroundColor: colors.error,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusSubtext: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 'auto',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  alertText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  // Search
  searchContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    zIndex: 100,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  voiceButton: {
    padding: spacing.xs,
  },
  searchResults: {
    position: 'absolute',
    top: '100%',
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginTop: spacing.xs,
    maxHeight: 400,
    borderWidth: 1,
    borderColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchResultLeft: {
    flex: 1,
  },
  searchResultSymbol: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  searchResultName: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  searchResultCategory: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
  },
  searchResultCategoryText: {
    ...typography.caption,
    fontWeight: '600',
  },
  noResults: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  noResultsText: {
    ...typography.body,
    color: colors.textTertiary,
  },
  scrollView: {
    flex: 1,
  },
  // Sections
  section: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  sectionAction: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  // Indices
  indicesGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  indexCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  indexHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  indexSymbol: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  liveText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '700',
    fontSize: 8,
  },
  indexLTP: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  indexChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 4,
  },
  indexChange: {
    ...typography.caption,
    fontWeight: '600',
  },
  indexPercent: {
    ...typography.caption,
  },
  // Quick Signal
  quickSignalCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  quickSignalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  quickSignalText: {
    flex: 1,
  },
  quickSignalTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  quickSignalSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  // Radar
  radarCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  radarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  radarTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  radarDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  radarTags: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  radarTag: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
  },
  radarTagText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
  },
  // Commodities
  comingSoonBadge: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  comingSoonText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
  },
  commodityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  commodityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.sm,
  },
  commodityName: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  // Performance
  performanceCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  performanceText: {
    flex: 1,
  },
  performanceTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  performanceSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
