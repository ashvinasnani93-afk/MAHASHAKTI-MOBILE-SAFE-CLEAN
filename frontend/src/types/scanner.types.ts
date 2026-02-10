// ==========================================
// SCANNER MODULE TYPES
// All scanner-related type definitions
// ==========================================

import { SignalType } from './api.types';

// Strength tags for signals
export type StrengthTag = 'STRONG_BUY' | 'STRONG_SELL' | 'MODERATE' | 'WEAK';

// Blast tags for option explosions
export type BlastTag = 'EARLY_BLAST' | 'MOMENTUM_BURST' | 'FULL_EXPLOSION';

// Confidence tags for stock momentum
export type ConfidenceTag = 'HIGH' | 'MEDIUM' | 'LOW';

// Tab types for scanner
// FINAL: 5 tabs as per execution order
export type ScannerTab = 
  | 'INTRADAY_STOCKS'   // Intraday stock momentum
  | 'INTRADAY_OPTIONS'  // Intraday explosion options
  | 'SWING_STOCKS'      // Swing stock setups
  | 'SWING_OPTIONS'     // Swing option plays
  | 'COMMODITY'         // Commodities (direction only)
  | 'INDEX_MOMENTUM'    // Legacy - redirect to INTRADAY_STOCKS
  | 'STOCK_MOMENTUM'    // Legacy - redirect to INTRADAY_STOCKS
  | 'OPTION_BLAST';     // Legacy - redirect to INTRADAY_OPTIONS

// ==========================================
// INDEX MOMENTUM TYPES
// ==========================================
export interface IndexMomentumItem {
  id: string;
  symbol: string;
  ltp: number;
  change: number;
  percentChange: number;
  breakoutStatus: boolean;
  volumeExpansion: boolean;
  signal: SignalType;
  strengthTag: StrengthTag;
  timestamp: string;
}

// ==========================================
// OPTION BLAST TYPES
// ==========================================
export interface OptionBlastItem {
  id: string;
  symbol: string;        // e.g., "NIFTY"
  strike: number;        // e.g., 25650
  optionType: 'CE' | 'PE';
  entryZone: number;     // Entry price zone
  currentLTP: number;    // Current LTP
  percentMove: number;   // % move from open
  openPrice: number;     // Today's open
  volume: number;
  volumeRatio: number;   // Volume vs average
  blastTag: BlastTag;
  signal: SignalType;
  timestamp: string;
}

// ==========================================
// STOCK MOMENTUM TYPES
// ==========================================
export interface StockMomentumItem {
  id: string;
  symbol: string;
  name: string;
  price: number;
  percentMove: number;
  volumeRatio: number;   // Volume vs average (e.g., 2.5x)
  signal: SignalType;
  confidenceTag: ConfidenceTag;
  breakoutConfirmed: boolean;
  isUpperCircuitTrap: boolean;
  timestamp: string;
}

// ==========================================
// SCANNER API RESPONSE TYPES
// ==========================================
export interface ScannerResponse<T> {
  status: boolean;
  data: T[];
  lastUpdated: string;
  message?: string;
}
