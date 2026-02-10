// ==========================================
// PAPER TRADE TYPES v2
// Discipline-first trading module
// Exit Engine Integration
// ==========================================

// Trade type
export type TradeType = 'STOCK' | 'OPTION' | 'COMMODITY';

// Trade direction
export type TradeDirection = 'BUY' | 'SELL';

// Position status
export type PositionStatus = 'OPEN' | 'PARTIAL' | 'CLOSED';

// Risk level based on P&L
export type RiskLevel = 'GREEN' | 'YELLOW' | 'RED';

// Exit Engine Status
export type ExitEngineStatus = 'SAFE' | 'TRAIL_ACTIVE' | 'EXIT_SIGNAL' | 'T1_HIT' | 'SL_HIT';

// Trade entry
export interface PaperTrade {
  id: string;
  symbol: string;
  tradeType: TradeType;
  direction: TradeDirection;
  entryPrice: number;
  quantity: number;
  currentQuantity: number; // After partial exits
  currentLTP: number;
  entryTime: string;
  exitTime?: string;
  exitPrice?: number;
  status: PositionStatus;
  // Option specific
  strike?: number;
  optionType?: 'CE' | 'PE';
  expiry?: string;
  // Calculated
  investedValue: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
  isProfit: boolean;
  riskLevel: RiskLevel;
  // Exit Engine Fields (UI layer - computed)
  exitEngineStatus: ExitEngineStatus;
  // Computed targets (auto-calculated based on entry)
  computedSL: number;      // 2% below entry for BUY
  computedT1: number;      // 3% above entry for BUY
  computedT2: number;      // 5% above entry for BUY
  rrRatio: number;         // Risk:Reward ratio
  t1Hit: boolean;
  slHit: boolean;
  momentumWarning: boolean; // True if losing momentum
}

// Trade summary with capital tracking
export interface TradeSummary {
  // Capital Management
  totalCapital: number;
  usedCapital: number;
  freeCapital: number;
  capitalExceeded: boolean;
  capitalUtilization: number; // Percentage
  // P&L
  realizedPnL: number;
  unrealizedPnL: number;
  totalPnL: number;
  // Statistics
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgRiskPerTrade: number;
  openPositions: number;
  // Discipline Warnings
  hasLossWarning: boolean;      // Any trade > -5%
  hasCapitalWarning: boolean;   // Capital usage > 80%
  maxDrawdown: number;          // Worst single trade P&L%
}

// Trade entry form - NO SL/TARGET (Exit Engine auto-calculates)
export interface TradeEntryForm {
  symbol: string;
  tradeType: TradeType;
  direction: TradeDirection;
  entryPrice: number;
  quantity: number;
  strike?: number;
  optionType?: 'CE' | 'PE';
  expiry?: string;
}

// Exit form
export interface ExitForm {
  tradeId: string;
  exitQuantity: number;
  exitPrice: number;
}

// LTP update payload
export interface LTPUpdate {
  symbol: string;
  ltp: number;
  change?: number;
  changePercent?: number;
}

// Discipline Alert
export interface DisciplineAlert {
  type: 'LOSS_WARNING' | 'CAPITAL_WARNING' | 'MOMENTUM_WARNING' | 'SL_BREACH';
  message: string;
  severity: 'WARNING' | 'CRITICAL';
  tradeId?: string;
}
