// ==========================================
// REAL-TIME MARKET SERVICE
// Smart Polling with Intelligent Caching
// Single Backend Architecture (Railway Node.js)
// ==========================================
// ARCHITECTURE:
// - /api/ltp (GET) → Lightweight, 3-5s polling for real-time LTP
// - /api/signal/intel (POST) → Heavy, only on load + 3-5 min refresh
// ==========================================

// Railway Backend URL
const RAILWAY_BACKEND = 'https://mahshakti-market-pro-production.up.railway.app';

// ==========================================
// TYPES
// ==========================================
export interface LTPUpdate {
  token: string;
  symbol: string;
  ltp: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  prevClose?: number;
  change?: number;
  changePercent?: number;
  timestamp: number;
  source?: string;
}

export interface SignalData {
  symbol: string;
  signal: string;
  confidence: string;
  reason: string;
  trend?: string;
  trendStrength?: string;
  rsi?: number;
  atr?: number;
  ema20?: number;
  ema50?: number;
  volatility?: string;
  noTradeZone?: boolean;
  noTradeReasons?: string[];
  htfAligned?: boolean;
  volumeConfirmed?: boolean;
  breakout?: boolean;
  breakoutType?: string;
  timestamp: string;
  mode: string;
}

export interface AlertData {
  type: 'SL_BREACH' | 'TARGET_APPROACH' | 'ABNORMAL_MOVE' | 'HIGH_IMPACT';
  symbol: string;
  currentPrice: number;
  triggerPrice: number;
  percentMove?: number;
  timestamp: number;
  message: string;
}

export interface AlertConfig {
  type: 'SL_BREACH' | 'TARGET_APPROACH' | 'ABNORMAL_MOVE';
  symbol: string;
  threshold: number;
  direction?: 'above' | 'below'; // For SL: below, For Target: above
  callback: (alert: AlertData) => void;
}

export interface TradePosition {
  symbol: string;
  entry: number;
  sl: number;
  target: number;
  quantity: number;
  type: 'LONG' | 'SHORT';
}

type LTPCallback = (data: LTPUpdate) => void;
type SignalCallback = (data: SignalData) => void;
type AlertCallback = (alert: AlertData) => void;

// ==========================================
// SMART POLLING MANAGER
// ==========================================
class MarketDataManager {
  private static instance: MarketDataManager;
  
  // LTP Subscriptions (Lightweight polling)
  private ltpSubscriptions: Map<string, Set<LTPCallback>> = new Map();
  private globalLTPCallbacks: Set<LTPCallback> = new Set();
  
  // Signal Subscriptions (Heavy - less frequent)
  private signalSubscriptions: Map<string, Set<SignalCallback>> = new Map();
  
  // Alerts (Based on LTP + stored positions)
  private alerts: Map<string, AlertConfig> = new Map();
  private alertCallbacks: Set<AlertCallback> = new Set();
  
  // Positions for SL/Target tracking
  private positions: Map<string, TradePosition> = new Map();
  
  // LTP Cache (updated frequently)
  private ltpCache: Map<string, LTPUpdate> = new Map();
  private previousLTP: Map<string, number> = new Map();
  
  // Signal Cache (updated less frequently)
  private signalCache: Map<string, SignalData> = new Map();
  private signalTimestamp: Map<string, number> = new Map();
  
  // Polling intervals
  private ltpPollingInterval: ReturnType<typeof setInterval> | null = null;
  private signalRefreshInterval: ReturnType<typeof setInterval> | null = null;
  private isLTPPolling: boolean = false;
  private isSignalRefreshing: boolean = false;
  
  // Config
  private ltpPollIntervalMs: number = 5000; // 5 seconds for LTP
  private signalRefreshIntervalMs: number = 180000; // 3 minutes for Intel
  
  // Connection status
  private _isConnected: boolean = false;
  private connectionListeners: Set<(connected: boolean) => void> = new Set();
  private lastSuccessfulPoll: number = 0;
  private ltpCallsCount: number = 0;
  private signalCallsCount: number = 0;
  
  // ==========================================
  // SINGLETON
  // ==========================================
  public static getInstance(): MarketDataManager {
    if (!MarketDataManager.instance) {
      MarketDataManager.instance = new MarketDataManager();
    }
    return MarketDataManager.instance;
  }
  
  private constructor() {
    console.log('[Market] MarketDataManager initialized');
  }
  
  // ==========================================
  // CONNECTION STATUS
  // ==========================================
  get isConnected(): boolean {
    return this._isConnected;
  }
  
  onConnectionChange(callback: (connected: boolean) => void): () => void {
    this.connectionListeners.add(callback);
    callback(this._isConnected);
    return () => {
      this.connectionListeners.delete(callback);
    };
  }
  
  private setConnected(connected: boolean) {
    if (this._isConnected !== connected) {
      this._isConnected = connected;
      this.connectionListeners.forEach(cb => cb(connected));
    }
  }
  
  // ==========================================
  // LTP POLLING (LIGHTWEIGHT - /api/ltp)
  // ==========================================
  startLTPPolling(): void {
    if (this.isLTPPolling) {
      return;
    }
    
    this.isLTPPolling = true;
    
    // Initial poll
    this.pollAllLTP();
    
    // Set up interval
    this.ltpPollingInterval = setInterval(() => {
      this.pollAllLTP();
    }, this.ltpPollIntervalMs);
  }
  
  stopLTPPolling(): void {
    if (!this.isLTPPolling) return;
    
    this.isLTPPolling = false;
    
    if (this.ltpPollingInterval) {
      clearInterval(this.ltpPollingInterval);
      this.ltpPollingInterval = null;
    }
  }
  
  private async pollAllLTP(): Promise<void> {
    const symbols = Array.from(this.ltpSubscriptions.keys());
    
    if (symbols.length === 0) {
      return;
    }
    
    
    const pollPromises = symbols.map(symbol => this.fetchLTP(symbol));
    
    try {
      await Promise.all(pollPromises);
      this.lastSuccessfulPoll = Date.now();
      this.setConnected(true);
    } catch (err) {
      console.error('[Market] LTP poll error:', err);
      this.setConnected(false);
    }
  }
  
  private async fetchLTP(symbol: string): Promise<void> {
    try {
      this.ltpCallsCount++;
      
      // Use lightweight /api/ltp endpoint (GET)
      const response = await fetch(`${RAILWAY_BACKEND}/api/ltp?symbol=${encodeURIComponent(symbol)}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status && data.ltp) {
        const previousPrice = this.previousLTP.get(symbol) || data.ltp;
        const change = data.ltp - previousPrice;
        const changePercent = previousPrice > 0 ? (change / previousPrice) * 100 : 0;
        
        const update: LTPUpdate = {
          token: symbol,
          symbol: symbol,
          ltp: data.ltp,
          open: data.open,
          high: data.high,
          low: data.low,
          close: data.close,
          prevClose: data.prevClose,
          change: change,
          changePercent: changePercent,
          timestamp: data.timestamp || Date.now(),
          source: data.source,
        };
        
        // Update cache
        this.ltpCache.set(symbol, update);
        this.previousLTP.set(symbol, data.ltp);
        
        // Notify LTP subscribers
        this.notifyLTPSubscribers(symbol, update);
        
        // Check alerts (SL, Target, Abnormal Move)
        this.checkAlerts(update);
      }
      
    } catch (err: any) {
      console.error(`[Market] LTP fetch error for ${symbol}:`, err.message);
    }
  }
  
  // ==========================================
  // SIGNAL REFRESH (HEAVY - /api/signal/intel)
  // ==========================================
  startSignalRefresh(): void {
    if (this.isSignalRefreshing) {
      return;
    }
    
    this.isSignalRefreshing = true;
    
    // Set up interval (NO initial call - signals fetched on screen load)
    this.signalRefreshInterval = setInterval(() => {
      this.refreshAllSignals();
    }, this.signalRefreshIntervalMs);
  }
  
  stopSignalRefresh(): void {
    if (!this.isSignalRefreshing) return;
    
    this.isSignalRefreshing = false;
    
    if (this.signalRefreshInterval) {
      clearInterval(this.signalRefreshInterval);
      this.signalRefreshInterval = null;
    }
  }
  
  private async refreshAllSignals(): Promise<void> {
    const symbols = Array.from(this.signalSubscriptions.keys());
    
    if (symbols.length === 0) {
      return;
    }
    
    
    for (const symbol of symbols) {
      await this.fetchSignal(symbol);
      // Small delay between heavy calls
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  async fetchSignal(symbol: string, timeframe: string = '5m'): Promise<SignalData | null> {
    try {
      this.signalCallsCount++;
      
      const response = await fetch(`${RAILWAY_BACKEND}/api/signal/intel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, timeframe }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status) {
        const intel = data.analysis?.intel || {};
        
        const signalData: SignalData = {
          symbol: symbol,
          signal: data.signal || 'WAIT',
          confidence: data.confidence || 'NONE',
          reason: data.reason || '',
          trend: intel.trend,
          trendStrength: data.analysis?.trend?.strength,
          rsi: intel.rsi,
          atr: intel.atr,
          ema20: intel.ema20,
          ema50: intel.ema50,
          volatility: intel.volatility?.trim(),
          noTradeZone: intel.noTradeZone,
          noTradeReasons: intel.noTradeReasons,
          htfAligned: intel.htfAligned,
          volumeConfirmed: data.analysis?.volume?.confirmed,
          breakout: data.analysis?.breakout?.breakout,
          breakoutType: data.analysis?.breakout?.type,
          timestamp: data.timestamp || new Date().toISOString(),
          mode: data.mode || 'INTELLIGENCE',
        };
        
        // Cache signal
        this.signalCache.set(symbol, signalData);
        this.signalTimestamp.set(symbol, Date.now());
        
        // Notify signal subscribers
        this.notifySignalSubscribers(symbol, signalData);
        
        return signalData;
      }
      
      return null;
      
    } catch (err: any) {
      console.error(`[Market] Signal fetch error for ${symbol}:`, err.message);
      return null;
    }
  }
  
  // ==========================================
  // SUBSCRIPTIONS
  // ==========================================
  subscribeLTP(symbol: string, callback: LTPCallback): () => void {
    if (!this.ltpSubscriptions.has(symbol)) {
      this.ltpSubscriptions.set(symbol, new Set());
    }
    this.ltpSubscriptions.get(symbol)!.add(callback);
    
    
    // Start LTP polling if not already
    if (!this.isLTPPolling) {
      this.startLTPPolling();
    }
    
    // Return cached value immediately
    const cached = this.ltpCache.get(symbol);
    if (cached) {
      setTimeout(() => callback(cached), 0);
    }
    
    return () => {
      this.ltpSubscriptions.get(symbol)?.delete(callback);
      if (this.ltpSubscriptions.get(symbol)?.size === 0) {
        this.ltpSubscriptions.delete(symbol);
      }
      
      if (this.ltpSubscriptions.size === 0) {
        this.stopLTPPolling();
      }
    };
  }
  
  subscribeLTPMultiple(symbols: string[], callback: LTPCallback): () => void {
    const unsubscribes = symbols.map(s => this.subscribeLTP(s, callback));
    return () => unsubscribes.forEach(unsub => unsub());
  }
  
  subscribeSignal(symbol: string, callback: SignalCallback): () => void {
    if (!this.signalSubscriptions.has(symbol)) {
      this.signalSubscriptions.set(symbol, new Set());
    }
    this.signalSubscriptions.get(symbol)!.add(callback);
    
    
    // Start signal refresh if not already
    if (!this.isSignalRefreshing) {
      this.startSignalRefresh();
    }
    
    // Return cached signal immediately
    const cached = this.signalCache.get(symbol);
    if (cached) {
      setTimeout(() => callback(cached), 0);
    }
    
    return () => {
      this.signalSubscriptions.get(symbol)?.delete(callback);
      if (this.signalSubscriptions.get(symbol)?.size === 0) {
        this.signalSubscriptions.delete(symbol);
      }
      
      if (this.signalSubscriptions.size === 0) {
        this.stopSignalRefresh();
      }
    };
  }
  
  subscribeGlobalLTP(callback: LTPCallback): () => void {
    this.globalLTPCallbacks.add(callback);
    return () => {
      this.globalLTPCallbacks.delete(callback);
    };
  }
  
  private notifyLTPSubscribers(symbol: string, update: LTPUpdate): void {
    this.ltpSubscriptions.get(symbol)?.forEach(cb => {
      try { cb(update); } catch (err) { console.error('[Market] LTP callback error:', err); }
    });
    
    this.globalLTPCallbacks.forEach(cb => {
      try { cb(update); } catch (err) { console.error('[Market] Global LTP callback error:', err); }
    });
  }
  
  private notifySignalSubscribers(symbol: string, signal: SignalData): void {
    this.signalSubscriptions.get(symbol)?.forEach(cb => {
      try { cb(signal); } catch (err) { console.error('[Market] Signal callback error:', err); }
    });
  }
  
  // ==========================================
  // POSITION TRACKING (For SL/Target Alerts)
  // ==========================================
  setPosition(position: TradePosition): void {
    this.positions.set(position.symbol, position);
    
    // Ensure LTP subscription for this symbol
    if (!this.ltpSubscriptions.has(position.symbol)) {
      this.subscribeLTP(position.symbol, () => {});
    }
  }
  
  removePosition(symbol: string): void {
    this.positions.delete(symbol);
  }
  
  getPosition(symbol: string): TradePosition | undefined {
    return this.positions.get(symbol);
  }
  
  // ==========================================
  // ALERTS (Based on LTP + Positions)
  // ==========================================
  addAlert(config: AlertConfig): string {
    const alertId = `${config.type}_${config.symbol}_${Date.now()}`;
    this.alerts.set(alertId, config);
    
    // Ensure LTP subscription
    if (!this.ltpSubscriptions.has(config.symbol)) {
      this.subscribeLTP(config.symbol, () => {});
    }
    
    return alertId;
  }
  
  removeAlert(alertId: string): void {
    this.alerts.delete(alertId);
  }
  
  onAlert(callback: AlertCallback): () => void {
    this.alertCallbacks.add(callback);
    return () => {
      this.alertCallbacks.delete(callback);
    };
  }
  
  private checkAlerts(update: LTPUpdate): void {
    // Check custom alerts
    this.alerts.forEach((config, alertId) => {
      if (config.symbol !== update.symbol) return;
      
      let triggered = false;
      let alertData: AlertData | null = null;
      
      switch (config.type) {
        case 'SL_BREACH':
          // For LONG: SL breach when price goes below threshold
          // For SHORT: SL breach when price goes above threshold
          const direction = config.direction || 'below';
          triggered = direction === 'below' 
            ? update.ltp <= config.threshold 
            : update.ltp >= config.threshold;
          
          if (triggered) {
            alertData = {
              type: 'SL_BREACH',
              symbol: config.symbol,
              currentPrice: update.ltp,
              triggerPrice: config.threshold,
              timestamp: Date.now(),
              message: `🚨 SL BREACHED! ${config.symbol} hit ${update.ltp.toFixed(2)} (SL: ${config.threshold})`,
            };
          }
          break;
          
        case 'TARGET_APPROACH':
          const percentToTarget = Math.abs((config.threshold - update.ltp) / config.threshold) * 100;
          triggered = percentToTarget <= 2; // Within 2% of target
          
          if (triggered) {
            alertData = {
              type: 'TARGET_APPROACH',
              symbol: config.symbol,
              currentPrice: update.ltp,
              triggerPrice: config.threshold,
              percentMove: 100 - percentToTarget,
              timestamp: Date.now(),
              message: `🎯 Target approaching! ${config.symbol} at ${update.ltp.toFixed(2)} (Target: ${config.threshold})`,
            };
          }
          break;
          
        case 'ABNORMAL_MOVE':
          triggered = Math.abs(update.changePercent || 0) >= config.threshold;
          
          if (triggered) {
            alertData = {
              type: 'ABNORMAL_MOVE',
              symbol: config.symbol,
              currentPrice: update.ltp,
              triggerPrice: 0,
              percentMove: update.changePercent,
              timestamp: Date.now(),
              message: `⚡ Explosive move! ${config.symbol} moved ${update.changePercent?.toFixed(2)}%`,
            };
          }
          break;
      }
      
      if (triggered && alertData) {
        config.callback(alertData);
        this.triggerAlert(alertData);
        
        // Remove one-time alerts
        if (config.type === 'SL_BREACH' || config.type === 'TARGET_APPROACH') {
          this.alerts.delete(alertId);
        }
      }
    });
    
    // Check position-based alerts
    const position = this.positions.get(update.symbol);
    if (position) {
      // SL Breach check
      const slBreached = position.type === 'LONG' 
        ? update.ltp <= position.sl 
        : update.ltp >= position.sl;
      
      if (slBreached) {
        this.triggerAlert({
          type: 'SL_BREACH',
          symbol: position.symbol,
          currentPrice: update.ltp,
          triggerPrice: position.sl,
          timestamp: Date.now(),
          message: `🚨 SL BREACHED! ${position.symbol} hit ${update.ltp.toFixed(2)} (SL: ${position.sl})`,
        });
      }
      
      // Target proximity check (within 2%)
      const percentToTarget = Math.abs((position.target - update.ltp) / position.target) * 100;
      if (percentToTarget <= 2) {
        this.triggerAlert({
          type: 'TARGET_APPROACH',
          symbol: position.symbol,
          currentPrice: update.ltp,
          triggerPrice: position.target,
          percentMove: 100 - percentToTarget,
          timestamp: Date.now(),
          message: `🎯 Target approaching! ${position.symbol} at ${update.ltp.toFixed(2)} (Target: ${position.target})`,
        });
      }
    }
    
    // Abnormal move detection (>1.5% change)
    if (Math.abs(update.changePercent || 0) >= 1.5) {
      this.triggerAlert({
        type: 'ABNORMAL_MOVE',
        symbol: update.symbol,
        currentPrice: update.ltp,
        triggerPrice: 0,
        percentMove: update.changePercent,
        timestamp: Date.now(),
        message: `⚡ ${update.symbol} moved ${update.changePercent?.toFixed(2)}%! High volatility.`,
      });
    }
  }
  
  private triggerAlert(alert: AlertData): void {
    this.alertCallbacks.forEach(cb => {
      try { cb(alert); } catch (err) { console.error('[Market] Alert callback error:', err); }
    });
  }
  
  // ==========================================
  // UTILITY
  // ==========================================
  getLTP(symbol: string): LTPUpdate | undefined {
    return this.ltpCache.get(symbol);
  }
  
  getSignal(symbol: string): SignalData | undefined {
    return this.signalCache.get(symbol);
  }
  
  getAllLTP(): Map<string, LTPUpdate> {
    return new Map(this.ltpCache);
  }
  
  getStatus(): {
    connected: boolean;
    ltpSubscriptions: number;
    signalSubscriptions: number;
    activeAlerts: number;
    activePositions: number;
    ltpPollInterval: number;
    signalRefreshInterval: number;
    lastPoll: number;
    ltpCallsTotal: number;
    signalCallsTotal: number;
  } {
    return {
      connected: this._isConnected,
      ltpSubscriptions: this.ltpSubscriptions.size,
      signalSubscriptions: this.signalSubscriptions.size,
      activeAlerts: this.alerts.size,
      activePositions: this.positions.size,
      ltpPollInterval: this.ltpPollIntervalMs,
      signalRefreshInterval: this.signalRefreshIntervalMs,
      lastPoll: this.lastSuccessfulPoll,
      ltpCallsTotal: this.ltpCallsCount,
      signalCallsTotal: this.signalCallsCount,
    };
  }
  
  // ==========================================
  // CLEANUP
  // ==========================================
  cleanup(): void {
    this.stopLTPPolling();
    this.stopSignalRefresh();
    this.ltpSubscriptions.clear();
    this.signalSubscriptions.clear();
    this.globalLTPCallbacks.clear();
    this.alertCallbacks.clear();
    this.alerts.clear();
    this.positions.clear();
    this.ltpCache.clear();
    this.signalCache.clear();
  }
}

// ==========================================
// SINGLETON EXPORT
// ==========================================
export const marketManager = MarketDataManager.getInstance();
export default marketManager;
