// ==========================================
// SIGNAL INTELLIGENCE TYPES
// Enhanced signal with behavior context
// ==========================================

import { SignalType } from '../../../types/api.types';

// Signal confidence levels
export type SignalConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

// Volatility context
export type VolatilityContext = 'LOW' | 'NORMAL' | 'HIGH' | 'EXTREME';

// Higher timeframe alignment
export type TimeframeAlignment = 'ALIGNED' | 'NEUTRAL' | 'CONTRARY';

// Enhanced signal with intelligence
export interface EnhancedSignal {
  // Original signal data
  id: string;
  symbol: string;
  originalSignal: SignalType;
  price: number;
  timestamp: string;
  entryPrice?: number;
  stopLoss?: number;
  target1?: number;
  target2?: number;
  
  // Intelligence additions
  confidence: SignalConfidence;
  volatilityContext: VolatilityContext;
  timeframeAlignment: TimeframeAlignment;
  
  // Behavioral modifiers
  displaySignal: SignalType; // May be downgraded
  isNoTradeZone: boolean;
  noTradeReason?: string;
  behaviorWarning?: string;
  showCaution: boolean;
  isBlocked: boolean;
  blockReason?: string;
}

// Signal intelligence context
export interface SignalIntelligenceContext {
  // Behavior factors
  disciplineScore: number;
  isRevengeMode: boolean;
  isOvertrading: boolean;
  consecutiveLosses: number;
  dailyLossNear: boolean;
  
  // Modifiers applied
  signalsDowngraded: boolean;
  downgradeReason?: string;
  cautionActive: boolean;
  cautionMessage?: string;
  tradingBlocked: boolean;
  blockReason?: string;
}
