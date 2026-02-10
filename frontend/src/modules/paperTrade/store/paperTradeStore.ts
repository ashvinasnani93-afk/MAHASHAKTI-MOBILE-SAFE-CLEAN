// ==========================================
// PAPER TRADE STORE v2 (Zustand)
// Exit Engine Integration
// Discipline-first - Capital limit enforcement
// ==========================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PaperTrade,
  TradeSummary,
  TradeEntryForm,
  PositionStatus,
  RiskLevel,
  ExitEngineStatus,
  DisciplineAlert,
} from '../types/paperTrade.types';

// Constants
const DEFAULT_CAPITAL = 100000; // ₹1,00,000
const RISK_THRESHOLDS = {
  YELLOW: -2, // Yellow at -2% loss
  RED: -5,    // Red at -5% loss
};

// Exit Engine Config
const EXIT_CONFIG = {
  SL_PERCENT: 2,      // 2% stop loss
  T1_PERCENT: 3,      // 3% target 1
  T2_PERCENT: 5,      // 5% target 2
  TRAIL_TRIGGER: 2,   // Trail after 2% profit
  MOMENTUM_WARN: -1.5, // Momentum warning at -1.5%
};

interface PaperTradeState {
  // Trades
  trades: PaperTrade[];
  
  // Settings
  totalCapital: number;
  
  // Actions
  addTrade: (form: TradeEntryForm) => { success: boolean; error?: string };
  updateLTP: (tradeId: string, ltp: number) => void;
  updateMultipleLTP: (updates: { tradeId: string; ltp: number }[]) => void;
  exitTrade: (tradeId: string, exitQuantity: number, exitPrice: number) => void;
  closeTrade: (tradeId: string, exitPrice: number) => void;
  deleteTrade: (tradeId: string) => void;
  resetAllTrades: () => void;
  setTotalCapital: (capital: number) => void;
  
  // Computed
  getSummary: () => TradeSummary;
  getOpenPositions: () => PaperTrade[];
  getClosedPositions: () => PaperTrade[];
  getUsedCapital: () => number;
  canAddTrade: (amount: number) => boolean;
  getDisciplineAlerts: () => DisciplineAlert[];
}

const generateId = () => `PT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Calculate risk level based on P&L percent
const calculateRiskLevel = (pnlPercent: number): RiskLevel => {
  if (pnlPercent >= 0) return 'GREEN';
  if (pnlPercent >= RISK_THRESHOLDS.RED) return 'YELLOW';
  return 'RED';
};

// Calculate Exit Engine Status
const calculateExitEngineStatus = (
  pnlPercent: number,
  ltp: number,
  sl: number,
  t1: number,
  direction: 'BUY' | 'SELL'
): { status: ExitEngineStatus; t1Hit: boolean; slHit: boolean; momentumWarning: boolean } => {
  let t1Hit = false;
  let slHit = false;
  let momentumWarning = false;
  let status: ExitEngineStatus = 'SAFE';
  
  if (direction === 'BUY') {
    t1Hit = ltp >= t1;
    slHit = ltp <= sl;
    momentumWarning = pnlPercent <= EXIT_CONFIG.MOMENTUM_WARN && pnlPercent > RISK_THRESHOLDS.RED;
  } else {
    t1Hit = ltp <= t1;
    slHit = ltp >= sl;
    momentumWarning = pnlPercent <= EXIT_CONFIG.MOMENTUM_WARN && pnlPercent > RISK_THRESHOLDS.RED;
  }
  
  if (slHit) {
    status = 'SL_HIT';
  } else if (t1Hit) {
    status = 'T1_HIT';
  } else if (pnlPercent >= EXIT_CONFIG.TRAIL_TRIGGER) {
    status = 'TRAIL_ACTIVE';
  } else if (pnlPercent <= RISK_THRESHOLDS.RED) {
    status = 'EXIT_SIGNAL';
  } else {
    status = 'SAFE';
  }
  
  return { status, t1Hit, slHit, momentumWarning };
};

// Calculate computed targets based on entry
const calculateTargets = (entryPrice: number, direction: 'BUY' | 'SELL') => {
  if (direction === 'BUY') {
    return {
      computedSL: entryPrice * (1 - EXIT_CONFIG.SL_PERCENT / 100),
      computedT1: entryPrice * (1 + EXIT_CONFIG.T1_PERCENT / 100),
      computedT2: entryPrice * (1 + EXIT_CONFIG.T2_PERCENT / 100),
      rrRatio: EXIT_CONFIG.T1_PERCENT / EXIT_CONFIG.SL_PERCENT,
    };
  } else {
    return {
      computedSL: entryPrice * (1 + EXIT_CONFIG.SL_PERCENT / 100),
      computedT1: entryPrice * (1 - EXIT_CONFIG.T1_PERCENT / 100),
      computedT2: entryPrice * (1 - EXIT_CONFIG.T2_PERCENT / 100),
      rrRatio: EXIT_CONFIG.T1_PERCENT / EXIT_CONFIG.SL_PERCENT,
    };
  }
};

export const usePaperTradeStore = create<PaperTradeState>()(
  persist(
    (set, get) => ({
      // Initial state
      trades: [],
      totalCapital: DEFAULT_CAPITAL,
      
      // Get used capital
      getUsedCapital: () => {
        const { trades } = get();
        return trades
          .filter(t => t.status !== 'CLOSED')
          .reduce((sum, t) => sum + (t.entryPrice * t.currentQuantity), 0);
      },
      
      // Check if can add trade
      canAddTrade: (amount: number) => {
        const { totalCapital } = get();
        const usedCapital = get().getUsedCapital();
        return (usedCapital + amount) <= totalCapital;
      },
      
      // Add new trade with Exit Engine calculations
      addTrade: (form) => {
        const investedValue = form.entryPrice * form.quantity;
        const { totalCapital } = get();
        const usedCapital = get().getUsedCapital();
        
        // Capital limit check
        if ((usedCapital + investedValue) > totalCapital) {
          return {
            success: false,
            error: `⚠ Capital limit exceeded! Available: ₹${(totalCapital - usedCapital).toFixed(0)}`,
          };
        }
        
        // Calculate Exit Engine targets
        const targets = calculateTargets(form.entryPrice, form.direction);
        
        const newTrade: PaperTrade = {
          id: generateId(),
          symbol: form.symbol.toUpperCase(),
          tradeType: form.tradeType,
          direction: form.direction,
          entryPrice: form.entryPrice,
          quantity: form.quantity,
          currentQuantity: form.quantity,
          currentLTP: form.entryPrice,
          entryTime: new Date().toISOString(),
          status: 'OPEN',
          strike: form.strike,
          optionType: form.optionType,
          expiry: form.expiry,
          investedValue,
          currentValue: investedValue,
          pnl: 0,
          pnlPercent: 0,
          isProfit: false,
          riskLevel: 'GREEN',
          // Exit Engine fields
          exitEngineStatus: 'SAFE',
          computedSL: targets.computedSL,
          computedT1: targets.computedT1,
          computedT2: targets.computedT2,
          rrRatio: targets.rrRatio,
          t1Hit: false,
          slHit: false,
          momentumWarning: false,
        };
        
        set((state) => ({ trades: [newTrade, ...state.trades] }));
        return { success: true };
      },
      
      // Update LTP for a single trade with Exit Engine
      updateLTP: (tradeId, ltp) => {
        set((state) => ({
          trades: state.trades.map((trade) => {
            if (trade.id !== tradeId || trade.status === 'CLOSED') return trade;
            
            const currentValue = ltp * trade.currentQuantity;
            const investedValue = trade.entryPrice * trade.currentQuantity;
            let pnl = currentValue - investedValue;
            
            // Reverse P&L for SELL trades
            if (trade.direction === 'SELL') {
              pnl = investedValue - currentValue;
            }
            
            const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0;
            const riskLevel = calculateRiskLevel(pnlPercent);
            
            // Calculate Exit Engine Status
            const exitEngine = calculateExitEngineStatus(
              pnlPercent,
              ltp,
              trade.computedSL,
              trade.computedT1,
              trade.direction
            );
            
            return {
              ...trade,
              currentLTP: ltp,
              currentValue,
              pnl,
              pnlPercent,
              isProfit: pnl >= 0,
              riskLevel,
              exitEngineStatus: exitEngine.status,
              t1Hit: exitEngine.t1Hit,
              slHit: exitEngine.slHit,
              momentumWarning: exitEngine.momentumWarning,
            };
          }),
        }));
      },
      
      // Batch update LTPs for performance
      updateMultipleLTP: (updates) => {
        set((state) => {
          const updateMap = new Map(updates.map(u => [u.tradeId, u.ltp]));
          
          return {
            trades: state.trades.map((trade) => {
              const newLTP = updateMap.get(trade.id);
              if (!newLTP || trade.status === 'CLOSED') return trade;
              
              const currentValue = newLTP * trade.currentQuantity;
              const investedValue = trade.entryPrice * trade.currentQuantity;
              let pnl = currentValue - investedValue;
              
              if (trade.direction === 'SELL') {
                pnl = investedValue - currentValue;
              }
              
              const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0;
              const riskLevel = calculateRiskLevel(pnlPercent);
              
              // Calculate Exit Engine Status
              const exitEngine = calculateExitEngineStatus(
                pnlPercent,
                newLTP,
                trade.computedSL,
                trade.computedT1,
                trade.direction
              );
              
              return {
                ...trade,
                currentLTP: newLTP,
                currentValue,
                pnl,
                pnlPercent,
                isProfit: pnl >= 0,
                riskLevel,
                exitEngineStatus: exitEngine.status,
                t1Hit: exitEngine.t1Hit,
                slHit: exitEngine.slHit,
                momentumWarning: exitEngine.momentumWarning,
              };
            }),
          };
        });
      },
      
      // Partial exit
      exitTrade: (tradeId, exitQuantity, exitPrice) => {
        set((state) => ({
          trades: state.trades.map((trade) => {
            if (trade.id !== tradeId) return trade;
            
            const newQuantity = trade.currentQuantity - exitQuantity;
            const status: PositionStatus = newQuantity <= 0 ? 'CLOSED' : 'PARTIAL';
            
            return {
              ...trade,
              currentQuantity: Math.max(0, newQuantity),
              status,
              exitPrice: status === 'CLOSED' ? exitPrice : trade.exitPrice,
              exitTime: status === 'CLOSED' ? new Date().toISOString() : trade.exitTime,
            };
          }),
        }));
      },
      
      // Full close
      closeTrade: (tradeId, exitPrice) => {
        set((state) => ({
          trades: state.trades.map((trade) => {
            if (trade.id !== tradeId) return trade;
            
            const realizedPnl = trade.direction === 'BUY'
              ? (exitPrice - trade.entryPrice) * trade.currentQuantity
              : (trade.entryPrice - exitPrice) * trade.currentQuantity;
            
            const pnlPercent = trade.investedValue > 0 
              ? (realizedPnl / trade.investedValue) * 100 
              : 0;
            
            return {
              ...trade,
              currentQuantity: 0,
              currentLTP: exitPrice,
              exitPrice,
              exitTime: new Date().toISOString(),
              status: 'CLOSED',
              pnl: realizedPnl,
              pnlPercent,
              isProfit: realizedPnl >= 0,
              riskLevel: calculateRiskLevel(pnlPercent),
              exitEngineStatus: realizedPnl >= 0 ? 'T1_HIT' : 'SL_HIT',
            };
          }),
        }));
      },
      
      // Delete trade
      deleteTrade: (tradeId) => {
        set((state) => ({
          trades: state.trades.filter((t) => t.id !== tradeId),
        }));
      },
      
      // Reset all
      resetAllTrades: () => {
        set({ trades: [] });
      },
      
      // Settings
      setTotalCapital: (capital) => set({ totalCapital: capital }),
      
      // Get Discipline Alerts
      getDisciplineAlerts: (): DisciplineAlert[] => {
        const { trades, totalCapital } = get();
        const alerts: DisciplineAlert[] = [];
        
        const openTrades = trades.filter(t => t.status !== 'CLOSED');
        const usedCapital = openTrades.reduce((sum, t) => sum + (t.entryPrice * t.currentQuantity), 0);
        const capitalUtilization = (usedCapital / totalCapital) * 100;
        
        // Capital warning > 80%
        if (capitalUtilization > 80) {
          alerts.push({
            type: 'CAPITAL_WARNING',
            message: `Capital usage at ${capitalUtilization.toFixed(0)}% - Discipline check!`,
            severity: 'CRITICAL',
          });
        }
        
        // Check each trade for warnings
        openTrades.forEach(trade => {
          // Loss > -5%
          if (trade.pnlPercent <= -5) {
            alerts.push({
              type: 'LOSS_WARNING',
              message: `${trade.symbol}: ${trade.pnlPercent.toFixed(1)}% loss - Consider exit`,
              severity: 'CRITICAL',
              tradeId: trade.id,
            });
          }
          
          // SL Hit
          if (trade.slHit) {
            alerts.push({
              type: 'SL_BREACH',
              message: `${trade.symbol}: Stop Loss breached!`,
              severity: 'CRITICAL',
              tradeId: trade.id,
            });
          }
          
          // Momentum Warning
          if (trade.momentumWarning) {
            alerts.push({
              type: 'MOMENTUM_WARNING',
              message: `${trade.symbol}: Losing momentum - Watch closely`,
              severity: 'WARNING',
              tradeId: trade.id,
            });
          }
        });
        
        return alerts;
      },
      
      // Get summary with capital tracking
      getSummary: (): TradeSummary => {
        const { trades, totalCapital } = get();
        
        const openTrades = trades.filter((t) => t.status !== 'CLOSED');
        const closedTrades = trades.filter((t) => t.status === 'CLOSED');
        
        const usedCapital = openTrades.reduce((sum, t) => sum + (t.entryPrice * t.currentQuantity), 0);
        const freeCapital = totalCapital - usedCapital;
        const capitalExceeded = usedCapital > totalCapital;
        const capitalUtilization = (usedCapital / totalCapital) * 100;
        
        const unrealizedPnL = openTrades.reduce((sum, t) => sum + t.pnl, 0);
        const realizedPnL = closedTrades.reduce((sum, t) => sum + t.pnl, 0);
        
        const winningTrades = closedTrades.filter((t) => t.isProfit).length;
        const losingTrades = closedTrades.filter((t) => !t.isProfit).length;
        const winRate = closedTrades.length > 0
          ? (winningTrades / closedTrades.length) * 100
          : 0;
        
        // Average risk = average of all trade invested amounts / total capital * 100
        const avgRiskPerTrade = trades.length > 0
          ? (trades.reduce((sum, t) => sum + t.investedValue, 0) / trades.length / totalCapital) * 100
          : 0;
        
        // Calculate max drawdown
        const allPnlPercents = openTrades.map(t => t.pnlPercent);
        const maxDrawdown = allPnlPercents.length > 0 ? Math.min(...allPnlPercents, 0) : 0;
        
        // Discipline warnings
        const hasLossWarning = openTrades.some(t => t.pnlPercent <= -5);
        const hasCapitalWarning = capitalUtilization > 80;
        
        return {
          totalCapital,
          usedCapital,
          freeCapital,
          capitalExceeded,
          capitalUtilization,
          realizedPnL,
          unrealizedPnL,
          totalPnL: realizedPnL + unrealizedPnL,
          totalTrades: trades.length,
          winningTrades,
          losingTrades,
          winRate,
          avgRiskPerTrade,
          openPositions: openTrades.length,
          hasLossWarning,
          hasCapitalWarning,
          maxDrawdown,
        };
      },
      
      // Get open positions
      getOpenPositions: () => {
        return get().trades.filter((t) => t.status !== 'CLOSED');
      },
      
      // Get closed positions
      getClosedPositions: () => {
        return get().trades.filter((t) => t.status === 'CLOSED');
      },
    }),
    {
      name: 'paper-trade-storage-v2',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
