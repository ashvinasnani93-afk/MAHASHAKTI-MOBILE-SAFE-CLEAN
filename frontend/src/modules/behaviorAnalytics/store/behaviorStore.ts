// ==========================================
// BEHAVIOR ANALYTICS STORE
// Reads from paperTradeStore - Computes behavior metrics
// ==========================================

import { create } from 'zustand';
import { usePaperTradeStore } from '../../paperTrade/store/paperTradeStore';
import { useRiskControlStore } from '../../riskControl/store/riskControlStore';
import {
  BehaviorReport,
  BehaviorStatus,
  RevengeTradeMetrics,
  OvertradingMetrics,
  SLDisciplineMetrics,
  HoldTimeMetrics,
  ConsecutiveLossMetrics,
  DisciplineScoreBreakdown,
  SignalModifier,
} from '../types/behavior.types';

// Constants
const REVENGE_TRADE_WINDOW = 30; // minutes after loss to consider revenge trading
const REVENGE_TRADE_COUNT = 2; // trades after loss within window = revenge mode
const OVERTRADING_HOURLY = 5;
const OVERTRADING_DAILY = 10;
const MIN_TRADES_FOR_ANALYSIS = 3;

interface BehaviorAnalyticsState {
  // Computed functions (no stored state - all computed from paperTradeStore)
  getBehaviorReport: () => BehaviorReport;
  getRevengeTradeMetrics: () => RevengeTradeMetrics;
  getOvertradingMetrics: () => OvertradingMetrics;
  getSLDisciplineMetrics: () => SLDisciplineMetrics;
  getHoldTimeMetrics: () => HoldTimeMetrics;
  getConsecutiveLossMetrics: () => ConsecutiveLossMetrics;
  getDisciplineScore: () => DisciplineScoreBreakdown;
  getSignalModifier: () => SignalModifier;
  getOverallStatus: () => BehaviorStatus;
}

// Helper: Calculate time difference in minutes
const getMinutesDiff = (date1: string, date2: string): number => {
  return Math.abs(new Date(date1).getTime() - new Date(date2).getTime()) / (1000 * 60);
};

// Helper: Check if within time window
const isWithinMinutes = (dateString: string, minutes: number): boolean => {
  const diff = Date.now() - new Date(dateString).getTime();
  return diff <= minutes * 60 * 1000;
};

// Helper: Check if today
const isToday = (dateString: string): boolean => {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

// Helper: Status from score
const getStatusFromScore = (score: number, thresholds: [number, number, number]): BehaviorStatus => {
  if (score >= thresholds[2]) return 'CALM';
  if (score >= thresholds[1]) return 'ALERT';
  if (score >= thresholds[0]) return 'WARNING';
  return 'DANGER';
};

export const useBehaviorAnalyticsStore = create<BehaviorAnalyticsState>()((set, get) => ({
  // Revenge Trade Detection
  getRevengeTradeMetrics: (): RevengeTradeMetrics => {
    const paperStore = usePaperTradeStore.getState();
    const trades = paperStore.trades;
    
    // Find last loss trade
    const closedTrades = trades.filter(t => t.status === 'CLOSED');
    const lastLoss = closedTrades.find(t => !t.isProfit);
    
    if (!lastLoss || !lastLoss.exitTime) {
      return {
        isRevengeMode: false,
        consecutiveLosses: 0,
        timeSinceLastLoss: 999,
        tradeCountAfterLoss: 0,
        riskLevel: 'CALM',
      };
    }
    
    const timeSinceLastLoss = getMinutesDiff(lastLoss.exitTime, new Date().toISOString());
    
    // Count trades opened after last loss within window
    const tradesAfterLoss = trades.filter(t => 
      new Date(t.entryTime) > new Date(lastLoss.exitTime!) &&
      isWithinMinutes(t.entryTime, REVENGE_TRADE_WINDOW)
    ).length;
    
    // Count consecutive losses
    let consecutiveLosses = 0;
    for (const trade of closedTrades) {
      if (!trade.isProfit) consecutiveLosses++;
      else break;
    }
    
    const isRevengeMode = timeSinceLastLoss <= REVENGE_TRADE_WINDOW && 
                          tradesAfterLoss >= REVENGE_TRADE_COUNT;
    
    let riskLevel: BehaviorStatus = 'CALM';
    if (isRevengeMode) riskLevel = 'DANGER';
    else if (consecutiveLosses >= 3) riskLevel = 'WARNING';
    else if (consecutiveLosses >= 2) riskLevel = 'ALERT';
    
    return {
      isRevengeMode,
      consecutiveLosses,
      timeSinceLastLoss,
      tradeCountAfterLoss: tradesAfterLoss,
      riskLevel,
    };
  },
  
  // Overtrading Detection
  getOvertradingMetrics: (): OvertradingMetrics => {
    const paperStore = usePaperTradeStore.getState();
    const trades = paperStore.trades;
    
    const tradesLastHour = trades.filter(t => isWithinMinutes(t.entryTime, 60)).length;
    const tradesToday = trades.filter(t => isToday(t.entryTime)).length;
    
    // Calculate avg time between trades (today)
    const todayTrades = trades.filter(t => isToday(t.entryTime)).sort(
      (a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime()
    );
    
    let avgTimeBetweenTrades = 60; // default 1 hour
    if (todayTrades.length >= 2) {
      let totalGap = 0;
      for (let i = 1; i < todayTrades.length; i++) {
        totalGap += getMinutesDiff(todayTrades[i].entryTime, todayTrades[i-1].entryTime);
      }
      avgTimeBetweenTrades = totalGap / (todayTrades.length - 1);
    }
    
    const isOvertrading = tradesLastHour >= OVERTRADING_HOURLY || tradesToday >= OVERTRADING_DAILY;
    
    let riskLevel: BehaviorStatus = 'CALM';
    if (isOvertrading) riskLevel = 'DANGER';
    else if (tradesLastHour >= OVERTRADING_HOURLY - 1 || tradesToday >= OVERTRADING_DAILY - 2) riskLevel = 'WARNING';
    else if (tradesLastHour >= OVERTRADING_HOURLY - 2) riskLevel = 'ALERT';
    
    return {
      isOvertrading,
      tradesLastHour,
      tradesToday,
      avgTimeBetweenTrades,
      riskLevel,
    };
  },
  
  // SL Discipline
  getSLDisciplineMetrics: (): SLDisciplineMetrics => {
    const paperStore = usePaperTradeStore.getState();
    const closedTrades = paperStore.trades.filter(t => t.status === 'CLOSED');
    
    if (closedTrades.length === 0) {
      return {
        totalClosedTrades: 0,
        slHonored: 0,
        slBroken: 0,
        slDisciplinePercent: 100,
        riskLevel: 'CALM',
      };
    }
    
    // Check if trade exited at or before SL (honored) or after (broken)
    let slHonored = 0;
    let slBroken = 0;
    
    closedTrades.forEach(trade => {
      if (!trade.isProfit && trade.exitPrice) {
        // For BUY trades: if exitPrice >= computedSL, SL was honored
        // For SELL trades: if exitPrice <= computedSL, SL was honored
        if (trade.direction === 'BUY') {
          if (trade.exitPrice >= trade.computedSL) slHonored++;
          else slBroken++;
        } else {
          if (trade.exitPrice <= trade.computedSL) slHonored++;
          else slBroken++;
        }
      } else if (trade.isProfit) {
        // Winners count as SL honored (didn't need SL)
        slHonored++;
      }
    });
    
    const slDisciplinePercent = closedTrades.length > 0 
      ? (slHonored / closedTrades.length) * 100 
      : 100;
    
    let riskLevel: BehaviorStatus = 'CALM';
    if (slDisciplinePercent < 50) riskLevel = 'DANGER';
    else if (slDisciplinePercent < 70) riskLevel = 'WARNING';
    else if (slDisciplinePercent < 85) riskLevel = 'ALERT';
    
    return {
      totalClosedTrades: closedTrades.length,
      slHonored,
      slBroken,
      slDisciplinePercent,
      riskLevel,
    };
  },
  
  // Hold Time Analysis
  getHoldTimeMetrics: (): HoldTimeMetrics => {
    const paperStore = usePaperTradeStore.getState();
    const closedTrades = paperStore.trades.filter(t => t.status === 'CLOSED' && t.exitTime);
    
    if (closedTrades.length < MIN_TRADES_FOR_ANALYSIS) {
      return {
        avgHoldTimeWin: 0,
        avgHoldTimeLoss: 0,
        holdTimeRatio: 1,
        isCuttingWinnersEarly: false,
        isHoldingLosersLong: false,
        riskLevel: 'CALM',
      };
    }
    
    const winners = closedTrades.filter(t => t.isProfit);
    const losers = closedTrades.filter(t => !t.isProfit);
    
    const avgHoldTimeWin = winners.length > 0 
      ? winners.reduce((sum, t) => sum + getMinutesDiff(t.entryTime, t.exitTime!), 0) / winners.length 
      : 0;
    
    const avgHoldTimeLoss = losers.length > 0
      ? losers.reduce((sum, t) => sum + getMinutesDiff(t.entryTime, t.exitTime!), 0) / losers.length
      : 0;
    
    const holdTimeRatio = avgHoldTimeLoss > 0 ? avgHoldTimeWin / avgHoldTimeLoss : 1;
    
    // Warning signs
    const isCuttingWinnersEarly = holdTimeRatio < 0.5; // Winners held half as long as losers
    const isHoldingLosersLong = holdTimeRatio < 0.7 && avgHoldTimeLoss > 30;
    
    let riskLevel: BehaviorStatus = 'CALM';
    if (isCuttingWinnersEarly && isHoldingLosersLong) riskLevel = 'DANGER';
    else if (isCuttingWinnersEarly || isHoldingLosersLong) riskLevel = 'WARNING';
    else if (holdTimeRatio < 1) riskLevel = 'ALERT';
    
    return {
      avgHoldTimeWin,
      avgHoldTimeLoss,
      holdTimeRatio,
      isCuttingWinnersEarly,
      isHoldingLosersLong,
      riskLevel,
    };
  },
  
  // Consecutive Loss Monitor
  getConsecutiveLossMetrics: (): ConsecutiveLossMetrics => {
    const paperStore = usePaperTradeStore.getState();
    const closedTrades = paperStore.trades.filter(t => t.status === 'CLOSED');
    
    // Current streak
    let currentStreak = 0;
    let streakPnL = 0;
    for (const trade of closedTrades) {
      if (!trade.isProfit) {
        currentStreak++;
        streakPnL += trade.pnl;
      } else {
        break;
      }
    }
    
    // Max streak ever
    let maxStreak = 0;
    let tempStreak = 0;
    for (const trade of closedTrades) {
      if (!trade.isProfit) {
        tempStreak++;
        maxStreak = Math.max(maxStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }
    
    const isInLossStreak = currentStreak >= 2;
    
    let riskLevel: BehaviorStatus = 'CALM';
    if (currentStreak >= 4) riskLevel = 'DANGER';
    else if (currentStreak >= 3) riskLevel = 'WARNING';
    else if (currentStreak >= 2) riskLevel = 'ALERT';
    
    return {
      currentStreak,
      maxStreak,
      isInLossStreak,
      streakPnL,
      riskLevel,
    };
  },
  
  // Discipline Score (0-100)
  getDisciplineScore: (): DisciplineScoreBreakdown => {
    const slMetrics = get().getSLDisciplineMetrics();
    const overtradeMetrics = get().getOvertradingMetrics();
    const revengeMetrics = get().getRevengeTradeMetrics();
    const riskStore = useRiskControlStore.getState();
    const portfolio = riskStore.getPortfolioSnapshot();
    
    // SL Discipline (0-25)
    const slDiscipline = Math.min(25, (slMetrics.slDisciplinePercent / 100) * 25);
    
    // Overtrading Control (0-25)
    let overtradingControl = 25;
    if (overtradeMetrics.isOvertrading) overtradingControl = 5;
    else if (overtradeMetrics.riskLevel === 'WARNING') overtradingControl = 15;
    else if (overtradeMetrics.riskLevel === 'ALERT') overtradingControl = 20;
    
    // Emotional Control (0-25)
    let emotionalControl = 25;
    if (revengeMetrics.isRevengeMode) emotionalControl = 0;
    else if (revengeMetrics.riskLevel === 'WARNING') emotionalControl = 10;
    else if (revengeMetrics.riskLevel === 'ALERT') emotionalControl = 18;
    
    // Risk Management (0-25)
    let riskManagement = 25;
    if (portfolio.usedCapitalPercent > 80) riskManagement = 5;
    else if (portfolio.usedCapitalPercent > 60) riskManagement = 15;
    else if (portfolio.usedCapitalPercent > 40) riskManagement = 22;
    
    const total = Math.round(slDiscipline + overtradingControl + emotionalControl + riskManagement);
    
    return {
      slDiscipline: Math.round(slDiscipline),
      overtradingControl: Math.round(overtradingControl),
      emotionalControl: Math.round(emotionalControl),
      riskManagement: Math.round(riskManagement),
      total,
    };
  },
  
  // Overall Status
  getOverallStatus: (): BehaviorStatus => {
    const score = get().getDisciplineScore();
    
    if (score.total >= 80) return 'CALM';
    if (score.total >= 60) return 'ALERT';
    if (score.total >= 40) return 'WARNING';
    return 'DANGER';
  },
  
  // Signal Modifier - Affects Signal UI
  getSignalModifier: (): SignalModifier => {
    const revenge = get().getRevengeTradeMetrics();
    const overtrading = get().getOvertradingMetrics();
    const disciplineScore = get().getDisciplineScore();
    const riskStore = useRiskControlStore.getState();
    const daily = riskStore.getDailyMetrics();
    
    let shouldDowngrade = false;
    let downgradeReason: string | undefined;
    let showCaution = false;
    let cautionMessage: string | undefined;
    let blockTrade = false;
    let blockReason: string | undefined;
    
    // Block if locked
    if (daily.isLocked) {
      blockTrade = true;
      blockReason = 'Daily loss limit breached - Trading locked';
    }
    
    // Block if revenge mode
    if (revenge.isRevengeMode) {
      blockTrade = true;
      blockReason = 'Revenge trading detected - Cool down required';
    }
    
    // Downgrade if overtrading
    if (overtrading.isOvertrading) {
      shouldDowngrade = true;
      downgradeReason = 'Overtrading - All signals downgraded to WAIT';
    }
    
    // Caution if discipline score low
    if (disciplineScore.total < 50) {
      showCaution = true;
      cautionMessage = `Discipline Score: ${disciplineScore.total}/100 - Trade with caution`;
    }
    
    // Caution if in loss streak
    if (revenge.consecutiveLosses >= 2) {
      showCaution = true;
      cautionMessage = `${revenge.consecutiveLosses} consecutive losses - Review strategy`;
    }
    
    return {
      shouldDowngrade,
      downgradeReason,
      showCaution,
      cautionMessage,
      blockTrade,
      blockReason,
    };
  },
  
  // Full Behavior Report
  getBehaviorReport: (): BehaviorReport => {
    const revengeTrade = get().getRevengeTradeMetrics();
    const overtrading = get().getOvertradingMetrics();
    const slDiscipline = get().getSLDisciplineMetrics();
    const holdTime = get().getHoldTimeMetrics();
    const consecutiveLoss = get().getConsecutiveLossMetrics();
    const disciplineScore = get().getDisciplineScore();
    const overallStatus = get().getOverallStatus();
    
    // Generate recommendations
    const recommendations: string[] = [];
    
    if (revengeTrade.isRevengeMode) {
      recommendations.push('🚨 Stop trading - You are in revenge mode');
    }
    if (overtrading.isOvertrading) {
      recommendations.push('⚠️ Slow down - Overtrading detected');
    }
    if (slDiscipline.slDisciplinePercent < 70) {
      recommendations.push('🛡️ Improve SL discipline - Honor your stop losses');
    }
    if (holdTime.isCuttingWinnersEarly) {
      recommendations.push('🎯 Let winners run - Avg win hold time too short');
    }
    if (holdTime.isHoldingLosersLong) {
      recommendations.push('✂️ Cut losers faster - Avg loss hold time too long');
    }
    if (consecutiveLoss.currentStreak >= 3) {
      recommendations.push('💡 Take a break - 3+ consecutive losses');
    }
    if (disciplineScore.total < 50) {
      recommendations.push('📊 Review your trading behavior - Score below 50');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('✅ All metrics healthy - Keep up the discipline!');
    }
    
    return {
      revengeTrade,
      overtrading,
      slDiscipline,
      holdTime,
      consecutiveLoss,
      disciplineScore,
      overallStatus,
      recommendations,
    };
  },
}));
