// ==========================================
// BEHAVIOR ANALYTICS TYPES
// Trader behavior monitoring system
// ==========================================

// Behavior status levels
export type BehaviorStatus = 'CALM' | 'ALERT' | 'WARNING' | 'DANGER';

// Revenge trade detection
export interface RevengeTradeMetrics {
  isRevengeMode: boolean;
  consecutiveLosses: number;
  timeSinceLastLoss: number; // minutes
  tradeCountAfterLoss: number;
  riskLevel: BehaviorStatus;
}

// Overtrading metrics
export interface OvertradingMetrics {
  isOvertrading: boolean;
  tradesLastHour: number;
  tradesToday: number;
  avgTimeBetweenTrades: number; // minutes
  riskLevel: BehaviorStatus;
}

// SL Discipline
export interface SLDisciplineMetrics {
  totalClosedTrades: number;
  slHonored: number; // Trades exited at or before SL
  slBroken: number;  // Trades where SL was ignored
  slDisciplinePercent: number;
  riskLevel: BehaviorStatus;
}

// Hold time analysis
export interface HoldTimeMetrics {
  avgHoldTimeWin: number; // minutes
  avgHoldTimeLoss: number; // minutes
  holdTimeRatio: number; // win/loss ratio
  isCuttingWinnersEarly: boolean;
  isHoldingLosersLong: boolean;
  riskLevel: BehaviorStatus;
}

// Consecutive loss monitor
export interface ConsecutiveLossMetrics {
  currentStreak: number;
  maxStreak: number;
  isInLossStreak: boolean;
  streakPnL: number;
  riskLevel: BehaviorStatus;
}

// Discipline Score breakdown
export interface DisciplineScoreBreakdown {
  slDiscipline: number;      // 0-25 points
  overtradingControl: number; // 0-25 points
  emotionalControl: number;   // 0-25 points (revenge trade avoidance)
  riskManagement: number;     // 0-25 points (position sizing, capital usage)
  total: number;              // 0-100
}

// Full behavior report
export interface BehaviorReport {
  revengeTrade: RevengeTradeMetrics;
  overtrading: OvertradingMetrics;
  slDiscipline: SLDisciplineMetrics;
  holdTime: HoldTimeMetrics;
  consecutiveLoss: ConsecutiveLossMetrics;
  disciplineScore: DisciplineScoreBreakdown;
  overallStatus: BehaviorStatus;
  recommendations: string[];
}

// Signal modifiers based on behavior
export interface SignalModifier {
  shouldDowngrade: boolean;
  downgradeReason?: string;
  showCaution: boolean;
  cautionMessage?: string;
  blockTrade: boolean;
  blockReason?: string;
}
