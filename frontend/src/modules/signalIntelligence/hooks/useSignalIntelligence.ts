// ==========================================
// SIGNAL INTELLIGENCE HOOK
// Applies behavior context to signals
// ==========================================

import { useMemo } from 'react';
import { Signal, OptionStrikeSignal, SignalType } from '../../../types/api.types';
import { useBehaviorAnalyticsStore } from '../../behaviorAnalytics';
import { 
  EnhancedSignal, 
  SignalIntelligenceContext,
  SignalConfidence,
  VolatilityContext,
  TimeframeAlignment,
} from '../types/signal.types';

// Confidence calculation (simplified - can be enhanced with real data)
const calculateConfidence = (signal: SignalType): SignalConfidence => {
  if (signal === 'STRONG_BUY' || signal === 'STRONG_SELL') return 'HIGH';
  if (signal === 'BUY' || signal === 'SELL') return 'MEDIUM';
  return 'LOW';
};

// Volatility context (simplified - can be enhanced with ATR/VIX data)
const getVolatilityContext = (): VolatilityContext => {
  // This would ideally come from backend
  return 'NORMAL';
};

// Timeframe alignment (simplified - can be enhanced with HTF data)
const getTimeframeAlignment = (): TimeframeAlignment => {
  // This would ideally come from backend
  return 'NEUTRAL';
};

export const useSignalIntelligence = () => {
  const getSignalModifier = useBehaviorAnalyticsStore((state) => state.getSignalModifier);
  const getBehaviorReport = useBehaviorAnalyticsStore((state) => state.getBehaviorReport);
  
  // Get current behavior context
  const context = useMemo((): SignalIntelligenceContext => {
    const modifier = getSignalModifier();
    const report = getBehaviorReport();
    
    return {
      disciplineScore: report.disciplineScore.total,
      isRevengeMode: report.revengeTrade.isRevengeMode,
      isOvertrading: report.overtrading.isOvertrading,
      consecutiveLosses: report.revengeTrade.consecutiveLosses,
      dailyLossNear: false, // Would check from riskControlStore
      signalsDowngraded: modifier.shouldDowngrade,
      downgradeReason: modifier.downgradeReason,
      cautionActive: modifier.showCaution,
      cautionMessage: modifier.cautionMessage,
      tradingBlocked: modifier.blockTrade,
      blockReason: modifier.blockReason,
    };
  }, [getSignalModifier, getBehaviorReport]);
  
  // Enhance a stock signal
  const enhanceStockSignal = useMemo(() => (signal: Signal): EnhancedSignal => {
    const modifier = getSignalModifier();
    const confidence = calculateConfidence(signal.type);
    
    // Determine display signal (may be downgraded)
    let displaySignal = signal.type;
    if (modifier.shouldDowngrade || modifier.blockTrade) {
      displaySignal = 'WAIT';
    }
    
    // Check no trade zone
    let isNoTradeZone = false;
    let noTradeReason: string | undefined;
    if (modifier.blockTrade) {
      isNoTradeZone = true;
      noTradeReason = modifier.blockReason;
    }
    
    return {
      id: signal.id,
      symbol: signal.symbol,
      originalSignal: signal.type,
      price: signal.price,
      timestamp: signal.timestamp,
      entryPrice: signal.entryPrice,
      stopLoss: signal.stopLoss,
      target1: signal.target1,
      target2: signal.target2,
      
      confidence,
      volatilityContext: getVolatilityContext(),
      timeframeAlignment: getTimeframeAlignment(),
      
      displaySignal,
      isNoTradeZone,
      noTradeReason,
      behaviorWarning: modifier.showCaution ? modifier.cautionMessage : undefined,
      showCaution: modifier.showCaution,
      isBlocked: modifier.blockTrade,
      blockReason: modifier.blockReason,
    };
  }, [getSignalModifier]);
  
  // Enhance option signal
  const enhanceOptionSignal = useMemo(() => (signal: OptionStrikeSignal): EnhancedSignal => {
    const modifier = getSignalModifier();
    const confidence = calculateConfidence(signal.signal);
    
    let displaySignal = signal.signal;
    if (modifier.shouldDowngrade || modifier.blockTrade) {
      displaySignal = 'WAIT';
    }
    
    let isNoTradeZone = false;
    let noTradeReason: string | undefined;
    if (modifier.blockTrade) {
      isNoTradeZone = true;
      noTradeReason = modifier.blockReason;
    }
    
    return {
      id: signal.id,
      symbol: `${signal.symbol} ${signal.strike} ${signal.optionType}`,
      originalSignal: signal.signal,
      price: signal.ltp,
      timestamp: signal.timestamp,
      entryPrice: signal.entryPrice,
      stopLoss: signal.stopLoss,
      target1: signal.target1,
      target2: signal.target2,
      
      confidence,
      volatilityContext: getVolatilityContext(),
      timeframeAlignment: getTimeframeAlignment(),
      
      displaySignal,
      isNoTradeZone,
      noTradeReason,
      behaviorWarning: modifier.showCaution ? modifier.cautionMessage : undefined,
      showCaution: modifier.showCaution,
      isBlocked: modifier.blockTrade,
      blockReason: modifier.blockReason,
    };
  }, [getSignalModifier]);
  
  return {
    context,
    enhanceStockSignal,
    enhanceOptionSignal,
  };
};
