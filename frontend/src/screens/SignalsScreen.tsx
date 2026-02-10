// ==========================================
// SIGNALS SCREEN - INSTITUTIONAL UI
// Priority 4: Complete Decision Engine UI
// ==========================================
// BACKEND FIELD MAPPING:
// - signal: BUY/SELL/WAIT/STRONG_BUY/STRONG_SELL
// - confidence: HIGH/MEDIUM/LOW/NONE
// - intel.htfAligned: true/false
// - intel.noTradeZone: true/false
// - intel.noTradeReasons: string[]
// - notes.safety: string[]
// - analysis.candle.changePercent: fast-move detection
// ==========================================

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity,
  RefreshControl,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { 
  SignalType, 
  SignalMode, 
} from '../types/api.types';
import { generateSignalId } from '../utils/calculations';
import { SignalCardSkeleton } from '../components/LoadingSkeleton';
import ErrorBanner from '../components/ErrorBanner';
import { useBehaviorAnalyticsStore } from '../modules/behaviorAnalytics';
import { useRiskControlStore } from '../modules/riskControl';
import { 
  useMarketConnection, 
  useGlobalAlerts,
  useMultipleLTP,
  useMultipleSignals,
} from '../hooks/useMarketData';
import marketManager, { AlertData, SignalData } from '../services/market.service';

// Render counter
let renderCount = 0;

// Default symbols
const SIGNAL_SYMBOLS = ['NIFTY', 'BANKNIFTY', 'FINNIFTY'];

// ==========================================
// SIGNAL COLOR MAPPING (EXACT BACKEND MATCH)
// ==========================================
const SIGNAL_COLORS = {
  'STRONG_BUY': '#00695C',    // Dark Teal Green - visibly distinct
  'BUY': '#4CAF50',           // Standard Green
  'WAIT': '#FFC107',          // Amber/Yellow
  'SELL': '#F44336',          // Standard Red
  'STRONG_SELL': '#B71C1C',   // Dark Red - visibly distinct
} as const;

const getSignalColor = (signal: string): string => {
  return SIGNAL_COLORS[signal as keyof typeof SIGNAL_COLORS] || colors.textSecondary;
};

// Confidence colors
const getConfidenceColor = (confidence: string): string => {
  switch (confidence) {
    case 'HIGH': return colors.success;
    case 'MEDIUM': return colors.warning;
    case 'LOW': return colors.error;
    default: return colors.textTertiary;
  }
};

// Volatility colors
const getVolatilityColor = (volatility?: string): string => {
  if (!volatility) return colors.textSecondary;
  const v = volatility.toUpperCase().trim();
  if (v === 'EXTREME') return colors.error;
  if (v === 'HIGH') return colors.warning;
  return colors.success;
};

// Trend colors
const getTrendColor = (trend?: string): string => {
  if (trend === 'UPTREND') return colors.success;
  if (trend === 'DOWNTREND') return colors.error;
  return colors.textSecondary;
};

// Fast move threshold (% change)
const FAST_MOVE_THRESHOLD = 1.5;

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function SignalsScreen() {
  renderCount++;

  // UI State
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [signalMode, setSignalMode] = useState<SignalMode>('INTELLIGENCE');
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Market connection
  const { isConnected: marketConnected, status: marketStatus } = useMarketConnection();
  
  // Real-time LTP (5s polling)
  const { ltpData: liveLTP, loading: ltpLoading } = useMultipleLTP(SIGNAL_SYMBOLS);
  
  // Signal Intelligence (3min refresh)
  const { signals: signalData, loading: signalLoading } = useMultipleSignals(SIGNAL_SYMBOLS);

  // Behavior Analytics
  const getSignalModifier = useBehaviorAnalyticsStore((state) => state.getSignalModifier);
  const getBehaviorReport = useBehaviorAnalyticsStore((state) => state.getBehaviorReport);
  const getDailyMetrics = useRiskControlStore((state) => state.getDailyMetrics);

  // Initial load complete
  useEffect(() => {
    if (!signalLoading && signalData.size > 0) {
      setIsInitialLoad(false);
    }
  }, [signalLoading, signalData.size]);

  // Global alert handler
  const handleAlert = useCallback((alert: AlertData) => {
    setAlertBanner(alert.message);
    setTimeout(() => setAlertBanner(null), 5000);
  }, []);
  
  useGlobalAlerts(handleAlert);

  // Behavior context
  const behaviorContext = useMemo(() => {
    const modifier = getSignalModifier();
    const report = getBehaviorReport();
    const daily = getDailyMetrics();
    
    return {
      disciplineScore: report.disciplineScore.total,
      showBehaviorWarning: modifier.showCaution || report.revengeTrade.isRevengeMode,
      behaviorWarningMessage: modifier.cautionMessage || 
        (report.revengeTrade.isRevengeMode ? '⚠ Behavior Risk - Revenge Mode' : ''),
      isBlocked: modifier.blockTrade || daily.isLocked,
      blockReason: modifier.blockReason || (daily.isLocked ? 'Daily loss limit reached' : ''),
    };
  }, [getSignalModifier, getBehaviorReport, getDailyMetrics]);

  // ==========================================
  // MERGE SIGNALS WITH LIVE LTP
  // ==========================================
  const mergedSignals = useMemo(() => {
    return SIGNAL_SYMBOLS.map(symbol => {
      const signal = signalData.get(symbol);
      const ltp = liveLTP.get(symbol);
      
      // Parse changePercent for fast-move detection
      const changePercent = parseFloat(ltp?.changePercent?.toString() || '0');
      const isFastMove = Math.abs(changePercent) >= FAST_MOVE_THRESHOLD;
      
      return {
        id: generateSignalId(symbol, signal?.signal || 'WAIT', signal?.timestamp || new Date().toISOString()),
        symbol,
        // Signal data from backend
        signal: signal?.signal || 'WAIT',
        confidence: signal?.confidence || 'NONE',
        reason: signal?.reason || (signalLoading ? 'Loading...' : 'Awaiting analysis'),
        trend: signal?.trend,
        trendStrength: signal?.trendStrength,
        rsi: signal?.rsi,
        atr: signal?.atr,
        ema20: signal?.ema20,
        ema50: signal?.ema50,
        volatility: signal?.volatility,
        timestamp: signal?.timestamp || new Date().toISOString(),
        mode: signalMode,
        
        // INSTITUTIONAL LAYER DATA (from backend)
        htfAligned: signal?.htfAligned,           // HTF Alignment
        noTradeZone: signal?.noTradeZone,         // No Trade Zone flag
        noTradeReasons: signal?.noTradeReasons,   // No Trade reasons array
        volumeConfirmed: signal?.volumeConfirmed, // Volume confirmation
        breakout: signal?.breakout,               // Breakout flag
        breakoutType: signal?.breakoutType,       // Breakout type
        
        // Live LTP data
        price: ltp?.ltp || signal?.ema20 || 0,
        open: ltp?.open,
        high: ltp?.high,
        low: ltp?.low,
        close: ltp?.close,
        ltpChange: ltp?.change,
        ltpChangePercent: changePercent,
        hasLiveLTP: !!ltp?.ltp,
        
        // Fast-move detection (from LTP change)
        isFastMove,
      };
    });
  }, [signalData, liveLTP, signalMode, signalLoading]);

  // Mode toggle
  const handleModeToggle = useCallback((value: boolean) => {
    setSignalMode(value ? 'INTELLIGENCE' : 'SIMPLE');
  }, []);

  // ==========================================
  // RENDER SIGNAL CARD (INSTITUTIONAL UI)
  // ==========================================
  const renderSignalCard = useCallback((item: any) => {
    const signalColor = getSignalColor(item.signal);
    const isIntelMode = item.mode === 'INTELLIGENCE';
    const isTradeBlocked = item.noTradeZone === true;
    
    // Determine if system allows trade
    const systemAllowsTrade = !isTradeBlocked && item.confidence !== 'NONE';
    
    return (
      <View 
        key={item.id} 
        style={[
          styles.signalCard, 
          { borderLeftColor: signalColor },
          isTradeBlocked && styles.blockedCard,
        ]}
      >
        {/* ==========================================
            1️⃣ NO TRADE ZONE BANNER (Prominent)
        ========================================== */}
        {isTradeBlocked && (
          <View style={styles.noTradeZoneBanner}>
            <View style={styles.noTradeZoneHeader}>
              <Ionicons name="ban" size={16} color={colors.textPrimary} />
              <Text style={styles.noTradeZoneTitle}>NO TRADE ZONE</Text>
            </View>
            {item.noTradeReasons && item.noTradeReasons.length > 0 && (
              <Text style={styles.noTradeZoneReasons}>
                Reasons: {item.noTradeReasons.join(', ')}
              </Text>
            )}
          </View>
        )}
        
        {/* ==========================================
            5️⃣ FAST-MOVE MARKER
        ========================================== */}
        {item.isFastMove && (
          <View style={styles.fastMoveBadge}>
            <Ionicons name="flash" size={12} color={colors.textPrimary} />
            <Text style={styles.fastMoveText}>FAST MOVE</Text>
            <Text style={styles.fastMovePercent}>
              {item.ltpChangePercent >= 0 ? '+' : ''}{item.ltpChangePercent.toFixed(2)}%
            </Text>
          </View>
        )}
        
        {/* Header Row */}
        <View style={styles.signalHeader}>
          <View style={styles.symbolRow}>
            <Text style={[styles.signalSymbol, isTradeBlocked && styles.blockedText]}>
              {item.symbol}
            </Text>
            
            {/* Mode Badge */}
            {isIntelMode && (
              <View style={styles.modeBadge}>
                <Ionicons name="flash" size={10} color={colors.primary} />
                <Text style={styles.modeBadgeText}>INTEL</Text>
              </View>
            )}
            
            {/* Live Badge */}
            {item.hasLiveLTP && (
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>LIVE</Text>
              </View>
            )}
          </View>
          
          {/* Signal Badge */}
          <View style={[
            styles.signalBadge, 
            { backgroundColor: signalColor },
            isTradeBlocked && styles.signalBadgeBlocked,
          ]}>
            <Text style={styles.signalBadgeText}>
              {item.signal.replace('_', ' ')}
            </Text>
          </View>
        </View>
        
        {/* Trade Status Indicator */}
        <View style={[
          styles.tradeStatusBar,
          systemAllowsTrade ? styles.tradeAllowed : styles.tradeBlocked,
        ]}>
          <Ionicons 
            name={systemAllowsTrade ? 'checkmark-circle' : 'close-circle'} 
            size={14} 
            color={systemAllowsTrade ? colors.success : colors.error} 
          />
          <Text style={[
            styles.tradeStatusText,
            { color: systemAllowsTrade ? colors.success : colors.error }
          ]}>
            {systemAllowsTrade ? '✅ System Allows Trade' : '❌ System Blocks Trade'}
          </Text>
        </View>
        
        {/* Price Row */}
        {item.price > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>LTP:</Text>
            <Text style={[styles.priceValue, isTradeBlocked && styles.blockedText]}>
              ₹{item.price.toFixed(2)}
            </Text>
            {item.ltpChangePercent !== undefined && item.ltpChangePercent !== 0 && (
              <Text style={[
                styles.priceChange,
                { color: item.ltpChangePercent >= 0 ? colors.success : colors.error }
              ]}>
                {item.ltpChangePercent >= 0 ? '+' : ''}{item.ltpChangePercent.toFixed(2)}%
              </Text>
            )}
          </View>
        )}
        
        {/* OHLC Row */}
        {item.hasLiveLTP && item.open && (
          <View style={styles.ohlcRow}>
            <Text style={styles.ohlcItem}>O: {item.open?.toFixed(1)}</Text>
            <Text style={styles.ohlcItem}>H: {item.high?.toFixed(1)}</Text>
            <Text style={styles.ohlcItem}>L: {item.low?.toFixed(1)}</Text>
            <Text style={styles.ohlcItem}>C: {item.close?.toFixed(1)}</Text>
          </View>
        )}
        
        {/* ==========================================
            INSTITUTIONAL TAGS ROW
        ========================================== */}
        {isIntelMode && (
          <View style={styles.institutionalRow}>
            {/* 2️⃣ HTF ALIGNMENT TAG */}
            {item.htfAligned !== undefined && (
              <View style={[
                styles.htfTag,
                item.htfAligned ? styles.htfAligned : styles.htfNotAligned,
              ]}>
                <Ionicons 
                  name={item.htfAligned ? 'checkmark-circle' : 'close-circle'} 
                  size={12} 
                  color={item.htfAligned ? colors.success : colors.error} 
                />
                <Text style={[
                  styles.htfTagText,
                  { color: item.htfAligned ? colors.success : colors.error }
                ]}>
                  HTF {item.htfAligned ? 'ALIGNED' : 'MISALIGNED'}
                </Text>
              </View>
            )}
            
            {/* Confidence */}
            <View style={[
              styles.institutionalBadge, 
              { borderColor: getConfidenceColor(item.confidence) }
            ]}>
              <Text style={[
                styles.institutionalLabel, 
                { color: getConfidenceColor(item.confidence) }
              ]}>
                {item.confidence}
              </Text>
            </View>
            
            {/* Volatility */}
            {item.volatility && (
              <View style={[
                styles.institutionalBadge, 
                { borderColor: getVolatilityColor(item.volatility) }
              ]}>
                <Ionicons name="pulse" size={10} color={getVolatilityColor(item.volatility)} />
                <Text style={[
                  styles.institutionalLabel, 
                  { color: getVolatilityColor(item.volatility) }
                ]}>
                  {item.volatility.trim()}
                </Text>
              </View>
            )}
            
            {/* Volume Confirmed */}
            {item.volumeConfirmed && (
              <View style={[styles.institutionalBadge, styles.volumeTag]}>
                <Ionicons name="bar-chart" size={10} color={colors.primary} />
                <Text style={[styles.institutionalLabel, { color: colors.primary }]}>VOL ✓</Text>
              </View>
            )}
            
            {/* Breakout */}
            {item.breakout && (
              <View style={[styles.institutionalBadge, styles.breakoutTag]}>
                <Ionicons name="rocket" size={10} color={colors.success} />
                <Text style={[styles.institutionalLabel, { color: colors.success }]}>
                  {item.breakoutType || 'BREAKOUT'}
                </Text>
              </View>
            )}
          </View>
        )}
        
        {/* Trend & RSI Row */}
        {isIntelMode && item.trend && (
          <View style={styles.trendRow}>
            <View style={styles.trendItem}>
              <Ionicons 
                name={item.trend === 'UPTREND' ? 'trending-up' : item.trend === 'DOWNTREND' ? 'trending-down' : 'remove'} 
                size={16} 
                color={getTrendColor(item.trend)} 
              />
              <Text style={[styles.trendText, { color: getTrendColor(item.trend) }]}>
                {item.trend} ({item.trendStrength || 'N/A'})
              </Text>
            </View>
            
            {item.rsi !== undefined && (
              <View style={styles.trendItem}>
                <Text style={styles.indicatorLabel}>RSI:</Text>
                <Text style={[
                  styles.indicatorValue,
                  { color: item.rsi > 70 ? colors.error : item.rsi < 30 ? colors.success : colors.textPrimary }
                ]}>
                  {item.rsi.toFixed(1)}
                </Text>
              </View>
            )}
            
            {item.atr !== undefined && (
              <View style={styles.trendItem}>
                <Text style={styles.indicatorLabel}>ATR:</Text>
                <Text style={styles.indicatorValue}>{item.atr.toFixed(2)}</Text>
              </View>
            )}
          </View>
        )}
        
        {/* EMA Values */}
        {isIntelMode && item.ema20 !== undefined && (
          <View style={styles.emaRow}>
            <View style={styles.emaItem}>
              <Text style={styles.emaLabel}>EMA20</Text>
              <Text style={styles.emaValue}>{item.ema20.toFixed(2)}</Text>
            </View>
            {item.ema50 !== undefined && (
              <View style={styles.emaItem}>
                <Text style={styles.emaLabel}>EMA50</Text>
                <Text style={styles.emaValue}>{item.ema50.toFixed(2)}</Text>
              </View>
            )}
          </View>
        )}
        
        {/* Reason */}
        {item.reason && (
          <View style={styles.reasonContainer}>
            <Ionicons name="information-circle" size={14} color={colors.primary} />
            <Text style={styles.reasonText}>{item.reason}</Text>
          </View>
        )}
        
        {/* Timestamp */}
        <Text style={styles.signalTime}>
          Signal: {new Date(item.timestamp).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    );
  }, []);

  // ==========================================
  // RENDER
  // ==========================================
  const isLoading = isInitialLoad && signalLoading;

  return (
    <View style={styles.container}>
      {/* Connection Status Bar */}
      <View style={[styles.statusBar, marketConnected ? styles.statusConnected : styles.statusDisconnected]}>
        <View style={[styles.statusDot, marketConnected ? styles.dotConnected : styles.dotDisconnected]} />
        <Text style={styles.statusText}>
          {marketConnected ? '🟢 LIVE' : '🔴 CONNECTING...'}
        </Text>
        <Text style={styles.statusSubtext}>
          LTP: {marketStatus.ltpPollInterval / 1000}s • Intel: {Math.round(marketStatus.signalRefreshInterval / 60000)}min
        </Text>
      </View>

      {/* Alert Banner (Fast Moves) */}
      {alertBanner && (
        <TouchableOpacity 
          style={styles.alertBanner}
          onPress={() => setAlertBanner(null)}
          activeOpacity={0.8}
        >
          <Ionicons name="flash" size={18} color={colors.textPrimary} />
          <Text style={styles.alertBannerText}>{alertBanner}</Text>
          <Ionicons name="close" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      )}

      {/* Connection Error */}
      {!marketConnected && !isLoading && (
        <ErrorBanner 
          message="Connecting to market data..." 
          onDismiss={() => {}}
          type="warning"
        />
      )}

      {/* Behavior Warning */}
      {behaviorContext.showBehaviorWarning && (
        <View style={styles.behaviorWarningBanner}>
          <Ionicons name="warning" size={16} color={colors.error} />
          <Text style={styles.behaviorWarningText}>
            {behaviorContext.behaviorWarningMessage}
          </Text>
        </View>
      )}

      {/* Trading Blocked */}
      {behaviorContext.isBlocked && (
        <View style={styles.systemBlockedBanner}>
          <Ionicons name="lock-closed" size={16} color={colors.textPrimary} />
          <Text style={styles.systemBlockedText}>
            🔴 TRADING BLOCKED - {behaviorContext.blockReason}
          </Text>
        </View>
      )}

      {/* Mode Toggle */}
      <View style={styles.modeHeader}>
        <View style={styles.modeInfo}>
          <Text style={styles.modeTitle}>Signal Engine</Text>
          <Text style={styles.modeSubtitle}>
            {signalMode === 'INTELLIGENCE' ? 'Institutional Analysis' : 'Quick Mode'}
          </Text>
        </View>
        
        <View style={styles.modeToggle}>
          <Text style={[styles.modeLabel, signalMode === 'SIMPLE' && styles.modeLabelActive]}>
            Simple
          </Text>
          <Switch
            value={signalMode === 'INTELLIGENCE'}
            onValueChange={handleModeToggle}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.textPrimary}
            style={styles.switch}
          />
          <Text style={[styles.modeLabel, signalMode === 'INTELLIGENCE' && styles.modeLabelActive]}>
            Intel
          </Text>
        </View>
      </View>

      {/* Signal Color Legend */}
      <View style={styles.legendBar}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SIGNAL_COLORS.STRONG_BUY }]} />
          <Text style={styles.legendText}>S.BUY</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SIGNAL_COLORS.BUY }]} />
          <Text style={styles.legendText}>BUY</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SIGNAL_COLORS.WAIT }]} />
          <Text style={styles.legendText}>WAIT</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SIGNAL_COLORS.SELL }]} />
          <Text style={styles.legendText}>SELL</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SIGNAL_COLORS.STRONG_SELL }]} />
          <Text style={styles.legendText}>S.SELL</Text>
        </View>
      </View>

      {/* Signals List */}
      {isLoading ? (
        <ScrollView style={styles.signalsList}>
          <SignalCardSkeleton />
          <SignalCardSkeleton />
          <SignalCardSkeleton />
        </ScrollView>
      ) : (
        <ScrollView 
          style={styles.signalsList} 
          showsVerticalScrollIndicator={false}
        >
          {mergedSignals.length > 0 ? (
            mergedSignals.map(renderSignalCard)
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="analytics" size={48} color={colors.textSecondary} />
              <Text style={styles.emptyTitle}>No Signals Available</Text>
              <Text style={styles.emptyText}>
                Intelligence engine analyzing market conditions.
              </Text>
            </View>
          )}
          
          <View style={{ height: 100 }} />
        </ScrollView>
      )}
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
  alertBannerText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  behaviorWarningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: colors.error,
  },
  behaviorWarningText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '600',
    flex: 1,
  },
  systemBlockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  systemBlockedText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  modeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modeInfo: {
    flex: 1,
  },
  modeTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  modeSubtitle: {
    ...typography.caption,
    color: colors.primary,
  },
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  modeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  modeLabelActive: {
    color: colors.primary,
  },
  switch: {
    transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }],
  },
  legendBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 9,
  },
  signalsList: {
    flex: 1,
  },
  signalCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  blockedCard: {
    backgroundColor: colors.errorBg,
    opacity: 0.95,
  },
  // NO TRADE ZONE BANNER
  noTradeZoneBanner: {
    backgroundColor: colors.error,
    marginHorizontal: -spacing.md,
    marginTop: -spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  noTradeZoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  noTradeZoneTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  noTradeZoneReasons: {
    ...typography.caption,
    color: colors.textPrimary,
    opacity: 0.9,
    marginTop: 4,
  },
  // FAST MOVE BADGE
  fastMoveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    gap: 4,
  },
  fastMoveText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  fastMovePercent: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  signalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  signalSymbol: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  blockedText: {
    opacity: 0.7,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  modeBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 9,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  liveBadgeText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '700',
    fontSize: 9,
  },
  signalBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  signalBadgeBlocked: {
    opacity: 0.6,
  },
  signalBadgeText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  // TRADE STATUS BAR
  tradeStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  tradeAllowed: {
    backgroundColor: colors.successBg,
  },
  tradeBlocked: {
    backgroundColor: colors.errorBg,
  },
  tradeStatusText: {
    ...typography.caption,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  priceLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  priceValue: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  priceChange: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  ohlcRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 6,
  },
  ohlcItem: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  // INSTITUTIONAL ROW
  institutionalRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  // HTF TAG
  htfTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
  },
  htfAligned: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  htfNotAligned: {
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
  },
  htfTagText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 10,
  },
  institutionalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 3,
  },
  institutionalLabel: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
  },
  volumeTag: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  breakoutTag: {
    borderColor: colors.success,
    backgroundColor: colors.successBg,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    padding: spacing.sm,
    borderRadius: 8,
  },
  trendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  trendText: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  indicatorLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  indicatorValue: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  emaRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.sm,
  },
  emaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  emaLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emaValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryBg,
    padding: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  reasonText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
  },
  signalTime: {
    ...typography.caption,
    color: colors.textTertiary,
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
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
