// ==========================================
// DETAIL SCREEN TYPES
// Unified detail view for all instruments
// ==========================================

import { SignalType } from './api.types';
import { StrengthTag } from './scanner.types';

// Detail screen source type
export type DetailSource = 'SCANNER' | 'SIGNAL' | 'DASHBOARD' | 'OPTION_CHAIN';

// Instrument type
export type InstrumentType = 'STOCK' | 'INDEX' | 'OPTION';

// EMA Trend status
export type EMATrendStatus = 'BULLISH' | 'BEARISH' | 'SIDEWAYS';

// RSI Zone
export type RSIZone = 'OVERSOLD' | 'NEUTRAL' | 'OVERBOUGHT';

// Risk level
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

// ==========================================
// PRICE SUMMARY
// ==========================================
export interface PriceSummary {
  ltp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  prevClose: number;
  change: number;
  percentChange: number;
  volume: number;
  avgVolume: number;
  week52High: number;
  week52Low: number;
}

// ==========================================
// SIGNAL SUMMARY
// ==========================================
export interface SignalSummary {
  equitySignal: SignalType;
  intradaySignal: SignalType;
  strengthTag: StrengthTag;
  lastSignalTime: string;
}

// ==========================================
// TECHNICAL INDICATORS
// ==========================================
export interface TechnicalIndicators {
  emaTrend: EMATrendStatus;
  ema9: number;
  ema21: number;
  rsiValue: number;
  rsiZone: RSIZone;
  volumeCondition: 'ABOVE_AVG' | 'BELOW_AVG' | 'NORMAL';
  volumeRatio: number;
  higherTimeframeAlignment: boolean;
  htfTrend: EMATrendStatus;
}

// ==========================================
// RISK MANAGEMENT
// ==========================================
export interface RiskManagement {
  stopLoss: number;
  target1: number;
  target2: number;
  riskRewardRatio: number;
  riskPercent: number;
  suggestedQuantity: number;
  maxLoss: number;
}

// ==========================================
// INSTITUTIONAL CONTEXT
// ==========================================
export interface InstitutionalContext {
  fiiActivity: 'BUYING' | 'SELLING' | 'NEUTRAL';
  diiActivity: 'BUYING' | 'SELLING' | 'NEUTRAL';
  optionPCR: number;
  maxPainStrike: number;
  note: string;
}

// ==========================================
// FULL DETAIL RESPONSE
// ==========================================
export interface DetailResponse {
  status: boolean;
  symbol: string;
  instrumentType: InstrumentType;
  strike?: number;
  optionType?: 'CE' | 'PE';
  priceSummary: PriceSummary;
  signalSummary: SignalSummary;
  technicalIndicators: TechnicalIndicators;
  riskManagement: RiskManagement;
  institutionalContext: InstitutionalContext;
  lastUpdated: string;
}
