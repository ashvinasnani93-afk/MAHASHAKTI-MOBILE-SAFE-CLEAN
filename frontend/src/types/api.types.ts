export interface IndexData {
  symbol: string;
  ltp: number;
  change: number;
  percentChange: number;
  high?: number;
  low?: number;
  open?: number;
  close?: number;
}

export interface StockData {
  symbol: string;
  name: string;
  ltp: number;
  change: number;
  percentChange: number;
  volume?: number;
  high?: number;
  low?: number;
  open?: number;
  close?: number;
  week52High?: number;
  week52Low?: number;
}

export type SignalType = 'BUY' | 'SELL' | 'STRONG_BUY' | 'STRONG_SELL' | 'WAIT';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
export type VolatilityLevel = 'NORMAL' | 'HIGH' | 'EXTREME';
export type SignalMode = 'SIMPLE' | 'INTELLIGENCE';

// Intelligence Signal Response from /api/signal/intel
export interface IntelligenceSignalResponse {
  status: boolean;
  symbol: string;
  signal: SignalType;
  confidence: ConfidenceLevel;
  reason: string;
  analysis?: {
    intel?: {
      ema20: number;
      ema50: number;
      rsi: number;
      atr: number;
      trend: string;
      trendStrength: string;
      volatility: VolatilityLevel;
      htfAligned: boolean;
      noTradeZone: boolean;
      noTradeReasons?: string[];
      volumeConfirmed: boolean;
      breakout: boolean;
      breakoutType: string | null;
    };
    [key: string]: any;
  };
  notes?: {
    vix?: string;
    safety?: string[];
    timeframe?: string;
    candleCount?: number;
    execTime?: string;
    [key: string]: any;
  };
  timestamp: string;
  mode: SignalMode;
}

// Simple Signal Response from /api/signal
export interface SimpleSignalResponse {
  status: boolean;
  symbol: string;
  signal: SignalType;
  confidence: ConfidenceLevel;
  reason: string;
  analysis?: any;
  notes?: any;
  timestamp: string;
  mode?: SignalMode;
}

export interface Signal {
  id: string;
  symbol: string;
  name?: string;
  type: SignalType;
  price: number;
  timestamp: string;
  entryPrice?: number;
  stopLoss?: number;
  target1?: number;
  target2?: number;
  trailActivationLevel?: number;
  // Intelligence fields
  confidence?: ConfidenceLevel;
  volatility?: VolatilityLevel;
  htfAlignment?: boolean;
  noTradeZone?: boolean;
  noTradeReasons?: string[];
  reason?: string;
  trend?: string;
  trendStrength?: string;
  rsi?: number;
  atr?: number;
  ema20?: number;
  ema50?: number;
  volumeConfirmed?: boolean;
  breakout?: boolean;
  breakoutType?: string | null;
  mode?: SignalMode;
}

export interface OptionStrikeSignal {
  id: string;
  symbol: string; // e.g., "NIFTY"
  strike: number; // e.g., 25650
  optionType: 'CE' | 'PE';
  signal: SignalType;
  ltp: number;
  timestamp: string;
  entryPrice?: number;
  stopLoss?: number;
  target1?: number;
  target2?: number;
  // Intelligence fields
  confidence?: ConfidenceLevel;
  volatility?: VolatilityLevel;
  htfAlignment?: boolean;
  noTradeZone?: boolean;
  reason?: string;
  mode?: SignalMode;
}

export interface OptionChainData {
  strike: number;
  callLTP: number;
  callVolume: number;
  callOI?: number;
  callSignal?: SignalType;
  putLTP: number;
  putVolume: number;
  putOI?: number;
  putSignal?: SignalType;
  atmStrike?: boolean;
}

export interface OptionChainResponse {
  symbol: string;
  expiryDate: string;
  underlyingPrice: number;
  data: OptionChainData[];
}

export interface ScannerResult {
  id: string;
  symbol: string;
  type: 'STOCK' | 'OPTION';
  scanType: 'BREAKOUT' | 'VOLUME_SPIKE' | 'EXPLOSIVE_MOVE';
  currentPrice: number;
  changePercent: number;
  volume: number;
  timestamp: string;
  strike?: number;
  optionType?: 'CE' | 'PE';
}
