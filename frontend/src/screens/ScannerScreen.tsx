// ==========================================
// SCANNER SCREEN - FINAL EXECUTION ORDER
// 5-tab intelligent scanner (Backend Aligned)
// 1️⃣ Intraday Stocks
// 2️⃣ Intraday Options (Explosion)
// 3️⃣ Swing Stocks
// 4️⃣ Swing Options
// 5️⃣ Commodities
// RULE: Scanner detects. Backend validates.
// ==========================================

import React, { useCallback, Suspense, lazy } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useScannerStore } from '../store/scannerStore';
import { ScannerTab } from '../types/scanner.types';
import { useRenderCounter } from '../utils/performance';

// Lazy load tabs for code splitting
const IntradayStocksTab = lazy(() => import('../modules/scanner/tabs/IntradayStocksTab'));
const IntradayOptionsTab = lazy(() => import('../modules/scanner/tabs/IntradayOptionsTab'));
const SwingStocksTab = lazy(() => import('../modules/scanner/tabs/SwingStocksTab'));
const SwingOptionsTab = lazy(() => import('../modules/scanner/tabs/SwingOptionsTab'));
const CommodityTab = lazy(() => import('../modules/scanner/tabs/CommodityTab'));

// Tab configuration - Final structure
const TAB_CONFIG: { key: ScannerTab; label: string; icon: string; mode: string }[] = [
  { key: 'INTRADAY_STOCKS', label: 'Stocks', icon: '📈', mode: 'INTRADAY' },
  { key: 'INTRADAY_OPTIONS', label: 'Options', icon: '🔥', mode: 'INTRADAY' },
  { key: 'SWING_STOCKS', label: 'Swing', icon: '📊', mode: 'SWING' },
  { key: 'SWING_OPTIONS', label: 'Swing Opt', icon: '💎', mode: 'SWING' },
  { key: 'COMMODITY', label: 'Commodity', icon: '🏆', mode: 'ALL' },
];

const TabFallback: React.FC = () => (
  <View style={styles.fallbackContainer}>
    <ActivityIndicator size="large" color={colors.primary} />
    <Text style={styles.fallbackText}>Loading Scanner...</Text>
  </View>
);

export default function ScannerScreen() {
  const renderCount = useRenderCounter('ScannerScreen', 5);

  // Store
  const activeTab = useScannerStore((state) => state.activeTab);
  const setActiveTab = useScannerStore((state) => state.setActiveTab);

  const handleTabPress = useCallback((tab: ScannerTab) => {
    if (tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [activeTab, setActiveTab]);

  // Get current mode
  const currentMode = TAB_CONFIG.find(t => t.key === activeTab)?.mode || 'INTRADAY';

  return (
    <View style={styles.container}>
      {/* Mode Banner */}
      <View style={[
        styles.modeBanner,
        currentMode === 'SWING' && styles.modeBannerSwing
      ]}>
        <Ionicons 
          name={currentMode === 'SWING' ? 'trending-up' : 'flash'} 
          size={14} 
          color={currentMode === 'SWING' ? colors.warning : colors.primary} 
        />
        <Text style={[
          styles.modeBannerText,
          currentMode === 'SWING' && styles.modeBannerTextSwing
        ]}>
          {currentMode === 'SWING' ? 'SWING MODE' : 'INTRADAY MODE'}
        </Text>
        <Text style={styles.modeNote}>
          Scanner detects → Backend validates
        </Text>
      </View>

      {/* Tab Bar - Scrollable for 5 tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.tabBarContainer}
        contentContainerStyle={styles.tabBar}
      >
        {TAB_CONFIG.map((config) => {
          const isActive = activeTab === config.key;
          return (
            <TouchableOpacity
              key={config.key}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              onPress={() => handleTabPress(config.key)}
              activeOpacity={0.7}
            >
              <Text style={styles.tabIcon}>{config.icon}</Text>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Tab Content */}
      <View style={styles.content}>
        <Suspense fallback={<TabFallback />}>
          {/* Intraday Stocks */}
          <View style={[
            styles.tabPane,
            { display: activeTab === 'INTRADAY_STOCKS' ? 'flex' : 'none' }
          ]}>
            <IntradayStocksTab />
          </View>

          {/* Intraday Options (Explosion) */}
          <View style={[
            styles.tabPane,
            { display: activeTab === 'INTRADAY_OPTIONS' ? 'flex' : 'none' }
          ]}>
            <IntradayOptionsTab />
          </View>

          {/* Swing Stocks */}
          <View style={[
            styles.tabPane,
            { display: activeTab === 'SWING_STOCKS' ? 'flex' : 'none' }
          ]}>
            <SwingStocksTab />
          </View>

          {/* Swing Options */}
          <View style={[
            styles.tabPane,
            { display: activeTab === 'SWING_OPTIONS' ? 'flex' : 'none' }
          ]}>
            <SwingOptionsTab />
          </View>

          {/* Commodities */}
          <View style={[
            styles.tabPane,
            { display: activeTab === 'COMMODITY' ? 'flex' : 'none' }
          ]}>
            <CommodityTab />
          </View>
        </Suspense>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  modeBannerSwing: {
    backgroundColor: colors.warningBg || '#332B00',
  },
  modeBannerText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  modeBannerTextSwing: {
    color: colors.warning,
  },
  modeNote: {
    ...typography.caption,
    color: colors.textTertiary,
    marginLeft: 'auto',
    fontSize: 10,
  },
  tabBarContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    gap: spacing.xs,
    minWidth: 80,
  },
  tabButtonActive: {
    backgroundColor: colors.primaryBg,
  },
  tabIcon: {
    fontSize: 14,
  },
  tabLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.primary,
  },
  content: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fallbackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  fallbackText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
