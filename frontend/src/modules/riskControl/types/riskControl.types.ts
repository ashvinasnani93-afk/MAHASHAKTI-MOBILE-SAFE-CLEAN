// ==========================================
// RISK CONTROL TYPES
// Portfolio-level discipline system
// ==========================================

// Risk status levels
export type RiskStatus = 'SAFE' | 'WARNING' | 'LOCKED';

// Exposure by trade type
export interface ExposureBreakdown {
  stockExposure: number;
  stockExposurePercent: number;
  optionExposure: number;
  optionExposurePercent: number;
  commodityExposure: number;
  commodityExposurePercent: number;
  totalExposure: number;
  totalExposurePercent: number;
}

// Daily metrics
export interface DailyMetrics {
  todayRealizedPnL: number;
  todayUnrealizedPnL: number;
  todayTotalPnL: number;
  dailyDrawdownPercent: number;
  tradesToday: number;
  tradesLastHour: number;
  isOvertrading: boolean;
  isLocked: boolean;
  lockReason?: string;
}

// Risk alerts
export type RiskAlertType = 
  | 'CAPITAL_HIGH'
  | 'CONSECUTIVE_LOSSES'
  | 'SINGLE_TRADE_LOSS'
  | 'LOW_WIN_RATE'
  | 'DAILY_LOSS_BREACH'
  | 'OVERTRADING';

export interface RiskAlert {
  type: RiskAlertType;
  message: string;
  severity: 'WARNING' | 'CRITICAL';
  timestamp: string;
}

// Portfolio snapshot
export interface PortfolioSnapshot {
  totalCapital: number;
  usedCapital: number;
  usedCapitalPercent: number;
  freeCapital: number;
  openPositions: number;
  maxRiskPerTrade: number;
  riskStatus: RiskStatus;
}

// Risk control settings (configurable)
export interface RiskControlSettings {
  defaultCapital: number;
  maxRiskPerTradePercent: number;
  maxDailyLossPercent: number;
  maxCapitalUsagePercent: number;
  overtradeHourlyLimit: number;
  overtradeDailyLimit: number;
}

// Full risk report
export interface RiskReport {
  portfolio: PortfolioSnapshot;
  exposure: ExposureBreakdown;
  daily: DailyMetrics;
  alerts: RiskAlert[];
  overallStatus: RiskStatus;
  lastUpdated: string;
}
