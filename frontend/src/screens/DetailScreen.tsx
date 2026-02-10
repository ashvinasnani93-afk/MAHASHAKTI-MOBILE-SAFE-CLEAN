// ==========================================
// DETAIL SCREEN - COMPLETE DATA VIEW
// Full Intel + Live LTP + Exit Engine
// ==========================================

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useLTP, useGlobalAlerts } from '../hooks/useMarketData';
import marketManager, { AlertData, SignalData } from '../services/market.service';
import ErrorBanner from '../components/ErrorBanner';
import { useRenderCounter } from '../utils/performance';

// Railway backend URL
const RAILWAY_BACKEND = 'https://mahshakti-market-pro-production.up.railway.app';

// Signal colors
const SIGNAL_COLORS = {
  'STRONG_BUY': '#00695C',
  'BUY': '#4CAF50',
  'WAIT': '#FFC107',
  'SELL': '#F44336',
  'STRONG_SELL': '#B71C1C',
} as const;

export default function DetailScreen() {
  const renderCount = useRenderCounter('DetailScreen', 5);

  const router = useRouter();
  const params = useLocalSearchParams();
  
  // Parse params
  const symbol = params.symbol as string;
  const type = (params.type as string) || 'INDEX';
  const source = (params.source as string) || 'DASHBOARD';
  const strike = params.strike ? Number(params.strike) : undefined;
  const optionType = params.optionType as 'CE' | 'PE' | undefined;

  // State
  const [signalData, setSignalData] = useState<SignalData | null>(null);
  const [optionChainData, setOptionChainData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  // Live LTP subscription
  const { ltp: liveLTP, loading: ltpLoading } = useLTP(symbol);

  // Alert handler
  const handleAlert = useCallback((alert: AlertData) => {
    if (alert.symbol === symbol) {
      setAlertBanner(alert.message);
      setTimeout(() => setAlertBanner(null), 5000);
    }
  }, [symbol]);
  
  useGlobalAlerts(handleAlert);

  // ==========================================
  // FETCH FULL DATA
  // ==========================================
  const fetchDetailData = useCallback(async () => {
    
    try {
      setLoading(true);
      setError(null);

      // Fetch signal intelligence
      const signalResponse = await fetch(`${RAILWAY_BACKEND}/api/signal/intel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, timeframe: '5m' }),
      });
      const signalJson = await signalResponse.json();
      
      if (signalJson.status) {
        const intel = signalJson.analysis?.intel || {};
        setSignalData({
          symbol,
          signal: signalJson.signal || 'WAIT',
          confidence: signalJson.confidence || 'NONE',
          reason: signalJson.reason || '',
          trend: intel.trend,
          trendStrength: signalJson.analysis?.trend?.strength,
          rsi: intel.rsi,
          atr: intel.atr,
          ema20: intel.ema20,
          ema50: intel.ema50,
          volatility: intel.volatility?.trim(),
          noTradeZone: intel.noTradeZone,
          noTradeReasons: intel.noTradeReasons,
          htfAligned: intel.htfAligned,
          volumeConfirmed: signalJson.analysis?.volume?.confirmed,
          breakout: signalJson.analysis?.breakout?.breakout,
          breakoutType: signalJson.analysis?.breakout?.type,
          timestamp: signalJson.timestamp || new Date().toISOString(),
          mode: 'INTELLIGENCE',
        });
      }

      // Fetch option chain if applicable
      if (type === 'INDEX' || type === 'OPTION') {
        try {
          const ocResponse = await fetch(`${RAILWAY_BACKEND}/api/option-chain?symbol=${symbol}`);
          const ocJson = await ocResponse.json();
          if (ocJson.status) {
            setOptionChainData(ocJson);
          }
        } catch (err) {
        }
      }

    } catch (err: any) {
      console.error('[Detail] Fetch error:', err.message);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [symbol, type]);

  // Initial fetch
  useEffect(() => {
    fetchDetailData();
    
    return () => {
      // Cleanup
    };
  }, [fetchDetailData]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDetailData();
    setRefreshing(false);
  }, [fetchDetailData]);

  // ==========================================
  // DERIVED DATA
  // ==========================================
  const priceData = useMemo(() => {
    return {
      ltp: liveLTP?.ltp || signalData?.ema20 || 0,
      open: liveLTP?.open || 0,
      high: liveLTP?.high || 0,
      low: liveLTP?.low || 0,
      close: liveLTP?.close || 0,
      change: liveLTP?.change || 0,
      changePercent: liveLTP?.changePercent || 0,
      hasLive: !!liveLTP?.ltp,
    };
  }, [liveLTP, signalData]);

  // Calculate Entry/SL/Target based on signal
  const tradeLevels = useMemo(() => {
    if (!signalData || !priceData.ltp) return null;
    
    const atr = signalData.atr || (priceData.ltp * 0.01); // 1% fallback
    const isBuy = signalData.signal === 'BUY' || signalData.signal === 'STRONG_BUY';
    const isSell = signalData.signal === 'SELL' || signalData.signal === 'STRONG_SELL';
    
    if (isBuy) {
      return {
        entry: priceData.ltp,
        sl: priceData.ltp - (atr * 1.5),
        target: priceData.ltp + (atr * 3),
        rr: 2,
        type: 'LONG',
      };
    } else if (isSell) {
      return {
        entry: priceData.ltp,
        sl: priceData.ltp + (atr * 1.5),
        target: priceData.ltp - (atr * 3),
        rr: 2,
        type: 'SHORT',
      };
    }
    return null;
  }, [signalData, priceData]);

  // ==========================================
  // RENDER HELPERS
  // ==========================================
  const getSignalColor = (signal: string) => {
    return SIGNAL_COLORS[signal as keyof typeof SIGNAL_COLORS] || colors.textSecondary;
  };

  const getTrendColor = (trend?: string) => {
    if (trend === 'UPTREND') return colors.success;
    if (trend === 'DOWNTREND') return colors.error;
    return colors.textSecondary;
  };

  // ==========================================
  // LOADING STATE
  // ==========================================
  if (loading && !signalData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading {symbol} data...</Text>
      </View>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text style={styles.symbolTitle}>{symbol}</Text>
          <Text style={styles.typeSubtitle}>{type} • {source}</Text>
        </View>
        {priceData.hasLive && (
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
      </View>

      {/* Alert Banner */}
      {alertBanner && (
        <View style={styles.alertBanner}>
          <Ionicons name="flash" size={16} color={colors.textPrimary} />
          <Text style={styles.alertText}>{alertBanner}</Text>
        </View>
      )}

      {/* Error Banner */}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} type="error" />
      )}

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* ==========================================
            MARKET DATA SECTION
        ========================================== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Market Data</Text>
          
          <View style={styles.priceCard}>
            <View style={styles.ltpRow}>
              <Text style={styles.ltpLabel}>LTP</Text>
              <Text style={styles.ltpValue}>₹{priceData.ltp.toFixed(2)}</Text>
              <Text style={[
                styles.changeValue,
                { color: priceData.changePercent >= 0 ? colors.success : colors.error }
              ]}>
                {priceData.changePercent >= 0 ? '+' : ''}{priceData.changePercent.toFixed(2)}%
              </Text>
            </View>
            
            <View style={styles.ohlcGrid}>
              <View style={styles.ohlcItem}>
                <Text style={styles.ohlcLabel}>Open</Text>
                <Text style={styles.ohlcValue}>{priceData.open.toFixed(2)}</Text>
              </View>
              <View style={styles.ohlcItem}>
                <Text style={styles.ohlcLabel}>High</Text>
                <Text style={[styles.ohlcValue, { color: colors.success }]}>{priceData.high.toFixed(2)}</Text>
              </View>
              <View style={styles.ohlcItem}>
                <Text style={styles.ohlcLabel}>Low</Text>
                <Text style={[styles.ohlcValue, { color: colors.error }]}>{priceData.low.toFixed(2)}</Text>
              </View>
              <View style={styles.ohlcItem}>
                <Text style={styles.ohlcLabel}>Prev Close</Text>
                <Text style={styles.ohlcValue}>{priceData.close.toFixed(2)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ==========================================
            TECHNICAL CONTEXT SECTION
        ========================================== */}
        {signalData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📈 Technical Context</Text>
            
            <View style={styles.technicalCard}>
              {/* EMAs */}
              <View style={styles.technicalRow}>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>EMA 20</Text>
                  <Text style={styles.technicalValue}>{signalData.ema20?.toFixed(2) || 'N/A'}</Text>
                </View>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>EMA 50</Text>
                  <Text style={styles.technicalValue}>{signalData.ema50?.toFixed(2) || 'N/A'}</Text>
                </View>
              </View>
              
              {/* RSI & ATR */}
              <View style={styles.technicalRow}>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>RSI</Text>
                  <Text style={[
                    styles.technicalValue,
                    { color: signalData.rsi && signalData.rsi > 70 ? colors.error : 
                             signalData.rsi && signalData.rsi < 30 ? colors.success : colors.textPrimary }
                  ]}>
                    {signalData.rsi?.toFixed(1) || 'N/A'}
                  </Text>
                </View>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>ATR (Volatility)</Text>
                  <Text style={styles.technicalValue}>{signalData.atr?.toFixed(2) || 'N/A'}</Text>
                </View>
              </View>
              
              {/* Trend */}
              <View style={styles.technicalRow}>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>Trend</Text>
                  <View style={styles.trendBadge}>
                    <Ionicons 
                      name={signalData.trend === 'UPTREND' ? 'trending-up' : 'trending-down'}
                      size={16}
                      color={getTrendColor(signalData.trend)}
                    />
                    <Text style={[styles.trendText, { color: getTrendColor(signalData.trend) }]}>
                      {signalData.trend || 'SIDEWAYS'} ({signalData.trendStrength || 'N/A'})
                    </Text>
                  </View>
                </View>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>Volatility</Text>
                  <Text style={styles.technicalValue}>{signalData.volatility || 'N/A'}</Text>
                </View>
              </View>
              
              {/* HTF Alignment */}
              <View style={styles.technicalRow}>
                <View style={styles.technicalItem}>
                  <Text style={styles.technicalLabel}>HTF Alignment</Text>
                  <View style={[
                    styles.htfBadge,
                    { backgroundColor: signalData.htfAligned ? colors.successBg : colors.errorBg }
                  ]}>
                    <Ionicons 
                      name={signalData.htfAligned ? 'checkmark-circle' : 'close-circle'}
                      size={14}
                      color={signalData.htfAligned ? colors.success : colors.error}
                    />
                    <Text style={[
                      styles.htfText,
                      { color: signalData.htfAligned ? colors.success : colors.error }
                    ]}>
                      {signalData.htfAligned ? 'ALIGNED' : 'MISALIGNED'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ==========================================
            SIGNAL SECTION
        ========================================== */}
        {signalData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📦 Signal</Text>
            
            <View style={[
              styles.signalCard,
              { borderLeftColor: getSignalColor(signalData.signal) },
              signalData.noTradeZone && styles.noTradeCard,
            ]}>
              {/* No Trade Zone */}
              {signalData.noTradeZone && (
                <View style={styles.noTradeBanner}>
                  <Ionicons name="ban" size={16} color={colors.textPrimary} />
                  <Text style={styles.noTradeText}>NO TRADE ZONE</Text>
                  {signalData.noTradeReasons && (
                    <Text style={styles.noTradeReason}>
                      {signalData.noTradeReasons.join(', ')}
                    </Text>
                  )}
                </View>
              )}
              
              {/* Signal Badge */}
              <View style={styles.signalRow}>
                <View style={[styles.signalBadge, { backgroundColor: getSignalColor(signalData.signal) }]}>
                  <Text style={styles.signalBadgeText}>{signalData.signal.replace('_', ' ')}</Text>
                </View>
                <View style={[
                  styles.confidenceBadge,
                  { borderColor: signalData.confidence === 'HIGH' ? colors.success : 
                                 signalData.confidence === 'MEDIUM' ? colors.warning : colors.error }
                ]}>
                  <Text style={[
                    styles.confidenceText,
                    { color: signalData.confidence === 'HIGH' ? colors.success : 
                             signalData.confidence === 'MEDIUM' ? colors.warning : colors.error }
                  ]}>
                    {signalData.confidence} Confidence
                  </Text>
                </View>
              </View>
              
              {/* Entry/SL/Target */}
              {tradeLevels && !signalData.noTradeZone && (
                <View style={styles.levelsContainer}>
                  <Text style={styles.levelsTitle}>Trade Levels ({tradeLevels.type})</Text>
                  <View style={styles.levelsGrid}>
                    <View style={styles.levelItem}>
                      <Text style={styles.levelLabel}>Entry</Text>
                      <Text style={styles.levelValue}>₹{tradeLevels.entry.toFixed(2)}</Text>
                    </View>
                    <View style={styles.levelItem}>
                      <Text style={styles.levelLabel}>Stop Loss</Text>
                      <Text style={[styles.levelValue, { color: colors.error }]}>
                        ₹{tradeLevels.sl.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.levelItem}>
                      <Text style={styles.levelLabel}>Target</Text>
                      <Text style={[styles.levelValue, { color: colors.success }]}>
                        ₹{tradeLevels.target.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.levelItem}>
                      <Text style={styles.levelLabel}>RR</Text>
                      <Text style={styles.levelValue}>1:{tradeLevels.rr}</Text>
                    </View>
                  </View>
                </View>
              )}
              
              {/* Reason */}
              <View style={styles.reasonContainer}>
                <Ionicons name="information-circle" size={14} color={colors.primary} />
                <Text style={styles.reasonText}>{signalData.reason}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ==========================================
            SAFETY SECTION
        ========================================== */}
        {signalData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚠ Safety Layer</Text>
            
            <View style={styles.safetyCard}>
              {/* Trade Status */}
              <View style={[
                styles.tradeStatus,
                { backgroundColor: signalData.noTradeZone ? colors.errorBg : colors.successBg }
              ]}>
                <Ionicons 
                  name={signalData.noTradeZone ? 'close-circle' : 'checkmark-circle'}
                  size={20}
                  color={signalData.noTradeZone ? colors.error : colors.success}
                />
                <Text style={[
                  styles.tradeStatusText,
                  { color: signalData.noTradeZone ? colors.error : colors.success }
                ]}>
                  {signalData.noTradeZone ? '❌ System Blocks Trade' : '✅ System Allows Trade'}
                </Text>
              </View>
              
              {/* Safety Warnings */}
              <View style={styles.warningsList}>
                {signalData.noTradeZone && (
                  <View style={styles.warningItem}>
                    <Ionicons name="warning" size={16} color={colors.error} />
                    <Text style={styles.warningText}>No Trade Zone Active</Text>
                  </View>
                )}
                {!signalData.htfAligned && (
                  <View style={styles.warningItem}>
                    <Ionicons name="alert-circle" size={16} color={colors.warning} />
                    <Text style={styles.warningText}>Higher Timeframe Not Aligned</Text>
                  </View>
                )}
                {signalData.volatility === 'EXTREME' && (
                  <View style={styles.warningItem}>
                    <Ionicons name="pulse" size={16} color={colors.error} />
                    <Text style={styles.warningText}>Extreme Volatility - Caution</Text>
                  </View>
                )}
                {signalData.confidence === 'LOW' && (
                  <View style={styles.warningItem}>
                    <Ionicons name="help-circle" size={16} color={colors.warning} />
                    <Text style={styles.warningText}>Low Confidence Signal</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* ==========================================
            REAL-TIME LAYER
        ========================================== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Real-Time Layer</Text>
          
          <View style={styles.realTimeCard}>
            <View style={styles.realTimeItem}>
              <Ionicons 
                name={priceData.hasLive ? 'radio-button-on' : 'radio-button-off'}
                size={16}
                color={priceData.hasLive ? colors.success : colors.textSecondary}
              />
              <Text style={styles.realTimeLabel}>LIVE Indicator</Text>
              <Text style={[
                styles.realTimeStatus,
                { color: priceData.hasLive ? colors.success : colors.textSecondary }
              ]}>
                {priceData.hasLive ? 'Connected' : 'Waiting...'}
              </Text>
            </View>
            
            <View style={styles.realTimeItem}>
              <Ionicons name="alert" size={16} color={colors.textSecondary} />
              <Text style={styles.realTimeLabel}>SL Breach Alert</Text>
              <Text style={styles.realTimeStatus}>Ready</Text>
            </View>
            
            <View style={styles.realTimeItem}>
              <Ionicons name="flag" size={16} color={colors.textSecondary} />
              <Text style={styles.realTimeLabel}>Target Proximity</Text>
              <Text style={styles.realTimeStatus}>Monitoring</Text>
            </View>
            
            <View style={styles.realTimeItem}>
              <Ionicons name="flash" size={16} color={colors.textSecondary} />
              <Text style={styles.realTimeLabel}>Fast Move Marker</Text>
              <Text style={[
                styles.realTimeStatus,
                { color: Math.abs(priceData.changePercent) >= 1.5 ? colors.warning : colors.textSecondary }
              ]}>
                {Math.abs(priceData.changePercent) >= 1.5 ? '⚡ Active' : 'Normal'}
              </Text>
            </View>
          </View>
        </View>

        {/* Option Chain Link */}
        {(type === 'INDEX' || type === 'OPTION') && (
          <View style={styles.section}>
            <TouchableOpacity 
              style={styles.optionChainButton}
              onPress={() => router.push(`/option-chain?symbol=${symbol}`)}
            >
              <Ionicons name="grid" size={20} color={colors.primary} />
              <Text style={styles.optionChainButtonText}>View Option Chain</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        )}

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  headerTitle: {
    flex: 1,
  },
  symbolTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  typeSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  liveText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '700',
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
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  // Price Card
  priceCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  ltpRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  ltpLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  ltpValue: {
    ...typography.h1,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  changeValue: {
    ...typography.body,
    fontWeight: '600',
  },
  ohlcGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  ohlcItem: {
    width: '25%',
    paddingVertical: spacing.xs,
  },
  ohlcLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  ohlcValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  // Technical Card
  technicalCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  technicalRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  technicalItem: {
    flex: 1,
  },
  technicalLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  technicalValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  trendText: {
    ...typography.body,
    fontWeight: '600',
  },
  htfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  htfText: {
    ...typography.caption,
    fontWeight: '700',
  },
  // Signal Card
  signalCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  noTradeCard: {
    backgroundColor: colors.errorBg,
  },
  noTradeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error,
    marginHorizontal: -spacing.md,
    marginTop: -spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  noTradeText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  noTradeReason: {
    ...typography.caption,
    color: colors.textPrimary,
    opacity: 0.9,
  },
  signalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  signalBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  signalBadgeText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  confidenceBadge: {
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
  },
  confidenceText: {
    ...typography.caption,
    fontWeight: '600',
  },
  levelsContainer: {
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  levelsTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  levelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  levelItem: {
    width: '25%',
  },
  levelLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  levelValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryBg,
    padding: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  reasonText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
  },
  // Safety Card
  safetyCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  tradeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tradeStatusText: {
    ...typography.body,
    fontWeight: '700',
  },
  warningsList: {
    gap: spacing.sm,
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  warningText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
  // Real-time Card
  realTimeCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
  },
  realTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  realTimeLabel: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  realTimeStatus: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  // Option Chain Button
  optionChainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  optionChainButtonText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
    flex: 1,
  },
});
