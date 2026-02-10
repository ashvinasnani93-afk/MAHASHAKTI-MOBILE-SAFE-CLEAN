// ==========================================
// RISK CONTROL STORE
// Reads from paperTradeStore - No duplicate data
// ==========================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePaperTradeStore } from '../../paperTrade/store/paperTradeStore';
import {
  RiskControlSettings,
  RiskReport,
  RiskStatus,
  RiskAlert,
  PortfolioSnapshot,
  ExposureBreakdown,
  DailyMetrics,
} from '../types/riskControl.types';

// Default settings
const DEFAULT_SETTINGS: RiskControlSettings = {
  defaultCapital: 100000,
  maxRiskPerTradePercent: 5,
  maxDailyLossPercent: 3,
  maxCapitalUsagePercent: 80,
  overtradeHourlyLimit: 5,
  overtradeDailyLimit: 10,
};

interface RiskControlState {
  settings: RiskControlSettings;
  
  // Actions
  updateSettings: (settings: Partial<RiskControlSettings>) => void;
  resetSettings: () => void;
  
  // Computed (reads from paperTradeStore)
  getRiskReport: () => RiskReport;
  getPortfolioSnapshot: () => PortfolioSnapshot;
  getExposureBreakdown: () => ExposureBreakdown;
  getDailyMetrics: () => DailyMetrics;
  getRiskAlerts: () => RiskAlert[];
  getOverallStatus: () => RiskStatus;
}

// Helper: Check if date is today
const isToday = (dateString: string): boolean => {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

// Helper: Check if within last hour
const isWithinLastHour = (dateString: string): boolean => {
  const date = new Date(dateString);
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  return date >= oneHourAgo;
};

export const useRiskControlStore = create<RiskControlState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      
      // Update settings
      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }));
      },
      
      // Reset to defaults
      resetSettings: () => {
        set({ settings: DEFAULT_SETTINGS });
      },
      
      // Get Portfolio Snapshot
      getPortfolioSnapshot: (): PortfolioSnapshot => {
        const { settings } = get();
        const paperStore = usePaperTradeStore.getState();
        const summary = paperStore.getSummary();
        
        const usedCapitalPercent = (summary.usedCapital / summary.totalCapital) * 100;
        
        // Determine risk status based on capital usage
        let riskStatus: RiskStatus = 'SAFE';
        if (usedCapitalPercent >= settings.maxCapitalUsagePercent) {
          riskStatus = 'LOCKED';
        } else if (usedCapitalPercent >= 60) {
          riskStatus = 'WARNING';
        }
        
        return {
          totalCapital: summary.totalCapital,
          usedCapital: summary.usedCapital,
          usedCapitalPercent,
          freeCapital: summary.freeCapital,
          openPositions: summary.openPositions,
          maxRiskPerTrade: settings.maxRiskPerTradePercent,
          riskStatus,
        };
      },
      
      // Get Exposure Breakdown by trade type
      getExposureBreakdown: (): ExposureBreakdown => {
        const paperStore = usePaperTradeStore.getState();
        const openTrades = paperStore.getOpenPositions();
        const totalCapital = paperStore.totalCapital;
        
        let stockExposure = 0;
        let optionExposure = 0;
        let commodityExposure = 0;
        
        openTrades.forEach((trade) => {
          const exposure = trade.entryPrice * trade.currentQuantity;
          switch (trade.tradeType) {
            case 'STOCK':
              stockExposure += exposure;
              break;
            case 'OPTION':
              optionExposure += exposure;
              break;
            case 'COMMODITY':
              commodityExposure += exposure;
              break;
          }
        });
        
        const totalExposure = stockExposure + optionExposure + commodityExposure;
        
        return {
          stockExposure,
          stockExposurePercent: totalCapital > 0 ? (stockExposure / totalCapital) * 100 : 0,
          optionExposure,
          optionExposurePercent: totalCapital > 0 ? (optionExposure / totalCapital) * 100 : 0,
          commodityExposure,
          commodityExposurePercent: totalCapital > 0 ? (commodityExposure / totalCapital) * 100 : 0,
          totalExposure,
          totalExposurePercent: totalCapital > 0 ? (totalExposure / totalCapital) * 100 : 0,
        };
      },
      
      // Get Daily Metrics
      getDailyMetrics: (): DailyMetrics => {
        const { settings } = get();
        const paperStore = usePaperTradeStore.getState();
        const trades = paperStore.trades;
        const totalCapital = paperStore.totalCapital;
        
        // Filter today's trades
        const todayTrades = trades.filter((t) => isToday(t.entryTime));
        const tradesLastHour = trades.filter((t) => isWithinLastHour(t.entryTime)).length;
        
        // Calculate today's P&L
        const openTrades = trades.filter((t) => t.status !== 'CLOSED');
        const closedToday = trades.filter((t) => t.status === 'CLOSED' && t.exitTime && isToday(t.exitTime));
        
        const todayRealizedPnL = closedToday.reduce((sum, t) => sum + t.pnl, 0);
        const todayUnrealizedPnL = openTrades.reduce((sum, t) => sum + t.pnl, 0);
        const todayTotalPnL = todayRealizedPnL + todayUnrealizedPnL;
        
        // Daily drawdown
        const dailyDrawdownPercent = totalCapital > 0 
          ? (Math.min(todayTotalPnL, 0) / totalCapital) * 100 
          : 0;
        
        // Overtrading check
        const isOvertrading = tradesLastHour >= settings.overtradeHourlyLimit || 
                              todayTrades.length >= settings.overtradeDailyLimit;
        
        // Lock check
        const dailyLossPercent = Math.abs(dailyDrawdownPercent);
        const isLocked = dailyLossPercent >= settings.maxDailyLossPercent;
        
        let lockReason: string | undefined;
        if (isLocked) {
          lockReason = `Daily loss ${dailyLossPercent.toFixed(1)}% exceeded limit of ${settings.maxDailyLossPercent}%`;
        }
        
        return {
          todayRealizedPnL,
          todayUnrealizedPnL,
          todayTotalPnL,
          dailyDrawdownPercent,
          tradesToday: todayTrades.length,
          tradesLastHour,
          isOvertrading,
          isLocked,
          lockReason,
        };
      },
      
      // Get Risk Alerts
      getRiskAlerts: (): RiskAlert[] => {
        const { settings } = get();
        const paperStore = usePaperTradeStore.getState();
        const trades = paperStore.trades;
        const summary = paperStore.getSummary();
        const alerts: RiskAlert[] = [];
        const now = new Date().toISOString();
        
        // 1. Capital > 85%
        const usedPercent = (summary.usedCapital / summary.totalCapital) * 100;
        if (usedPercent >= 85) {
          alerts.push({
            type: 'CAPITAL_HIGH',
            message: `Capital usage at ${usedPercent.toFixed(0)}% - Near limit!`,
            severity: 'CRITICAL',
            timestamp: now,
          });
        }
        
        // 2. Consecutive losses (last 3 closed trades)
        const closedTrades = trades.filter((t) => t.status === 'CLOSED').slice(0, 3);
        if (closedTrades.length >= 3) {
          const allLosses = closedTrades.every((t) => !t.isProfit);
          if (allLosses) {
            alerts.push({
              type: 'CONSECUTIVE_LOSSES',
              message: '3 consecutive losses - Take a break!',
              severity: 'CRITICAL',
              timestamp: now,
            });
          }
        }
        
        // 3. Single trade loss > max risk
        const openTrades = trades.filter((t) => t.status !== 'CLOSED');
        openTrades.forEach((trade) => {
          if (Math.abs(trade.pnlPercent) > settings.maxRiskPerTradePercent && !trade.isProfit) {
            alerts.push({
              type: 'SINGLE_TRADE_LOSS',
              message: `${trade.symbol}: ${trade.pnlPercent.toFixed(1)}% loss exceeds max risk`,
              severity: 'CRITICAL',
              timestamp: now,
            });
          }
        });
        
        // 4. Win rate < 40% (last 10 trades)
        const last10Closed = trades.filter((t) => t.status === 'CLOSED').slice(0, 10);
        if (last10Closed.length >= 5) {
          const wins = last10Closed.filter((t) => t.isProfit).length;
          const winRate = (wins / last10Closed.length) * 100;
          if (winRate < 40) {
            alerts.push({
              type: 'LOW_WIN_RATE',
              message: `Win rate ${winRate.toFixed(0)}% (last ${last10Closed.length} trades) - Review strategy`,
              severity: 'WARNING',
              timestamp: now,
            });
          }
        }
        
        // 5. Daily loss breach
        const daily = get().getDailyMetrics();
        if (daily.isLocked) {
          alerts.push({
            type: 'DAILY_LOSS_BREACH',
            message: daily.lockReason || 'Daily loss limit breached',
            severity: 'CRITICAL',
            timestamp: now,
          });
        }
        
        // 6. Overtrading
        if (daily.isOvertrading) {
          alerts.push({
            type: 'OVERTRADING',
            message: `Overtrading detected: ${daily.tradesLastHour}/hr, ${daily.tradesToday}/day`,
            severity: 'WARNING',
            timestamp: now,
          });
        }
        
        return alerts;
      },
      
      // Get Overall Status
      getOverallStatus: (): RiskStatus => {
        const portfolio = get().getPortfolioSnapshot();
        const daily = get().getDailyMetrics();
        const alerts = get().getRiskAlerts();
        
        // LOCKED if daily loss breached or capital maxed
        if (daily.isLocked || portfolio.riskStatus === 'LOCKED') {
          return 'LOCKED';
        }
        
        // WARNING if any critical alerts or warning status
        const hasCritical = alerts.some((a) => a.severity === 'CRITICAL');
        if (hasCritical || portfolio.riskStatus === 'WARNING') {
          return 'WARNING';
        }
        
        return 'SAFE';
      },
      
      // Get Full Risk Report
      getRiskReport: (): RiskReport => {
        return {
          portfolio: get().getPortfolioSnapshot(),
          exposure: get().getExposureBreakdown(),
          daily: get().getDailyMetrics(),
          alerts: get().getRiskAlerts(),
          overallStatus: get().getOverallStatus(),
          lastUpdated: new Date().toISOString(),
        };
      },
    }),
    {
      name: 'risk-control-settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ settings: state.settings }), // Only persist settings
    }
  )
);
