// ==========================================
// useMarketData Hooks
// React hooks for real-time market data
// ARCHITECTURE:
// - LTP hooks → Lightweight /api/ltp (5s polling)
// - Signal hooks → Heavy /api/signal/intel (3min refresh)
// ==========================================

import { useState, useEffect, useCallback, useRef } from 'react';
import { Vibration, Platform } from 'react-native';
import marketManager, { 
  LTPUpdate, 
  SignalData, 
  AlertData, 
  AlertConfig,
  TradePosition,
} from '../services/market.service';

// ==========================================
// HOOK: useMarketConnection
// Manages market data connection lifecycle
// ==========================================
export function useMarketConnection() {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState(marketManager.getStatus());
  
  useEffect(() => {
    const unsubscribe = marketManager.onConnectionChange((connected) => {
      setIsConnected(connected);
      setStatus(marketManager.getStatus());
    });
    
    const interval = setInterval(() => {
      setStatus(marketManager.getStatus());
    }, 3000);
    
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);
  
  return {
    isConnected,
    status,
  };
}

// ==========================================
// HOOK: useLTP
// Subscribe to single symbol LTP (lightweight polling)
// ==========================================
export function useLTP(symbol: string) {
  const [ltp, setLTP] = useState<LTPUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (!symbol) return;
    
    setLoading(true);
    
    const unsubscribe = marketManager.subscribeLTP(symbol, (update) => {
      setLTP(update);
      setLoading(false);
    });
    
    const cached = marketManager.getLTP(symbol);
    if (cached) {
      setLTP(cached);
      setLoading(false);
    }
    
    return () => {
      unsubscribe();
    };
  }, [symbol]);
  
  return { ltp, loading };
}

// ==========================================
// HOOK: useMultipleLTP
// Subscribe to multiple symbols LTP
// ==========================================
export function useMultipleLTP(symbols: string[]) {
  const [ltpData, setLTPData] = useState<Map<string, LTPUpdate>>(new Map());
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (!symbols.length) return;
    
    setLoading(true);
    
    const handleUpdate = (update: LTPUpdate) => {
      setLTPData(prev => {
        const newMap = new Map(prev);
        newMap.set(update.symbol, update);
        return newMap;
      });
      setLoading(false);
    };
    
    const unsubscribe = marketManager.subscribeLTPMultiple(symbols, handleUpdate);
    
    symbols.forEach(symbol => {
      const cached = marketManager.getLTP(symbol);
      if (cached) {
        setLTPData(prev => {
          const newMap = new Map(prev);
          newMap.set(symbol, cached);
          return newMap;
        });
      }
    });
    
    return () => {
      unsubscribe();
    };
  }, [symbols.join(',')]);
  
  return { ltpData, loading };
}

// ==========================================
// HOOK: useIndexLTP
// Pre-configured for NIFTY, BANKNIFTY, FINNIFTY
// ==========================================
export function useIndexLTP() {
  const symbols = ['NIFTY', 'BANKNIFTY', 'FINNIFTY'];
  const { ltpData, loading } = useMultipleLTP(symbols);
  
  return {
    nifty: ltpData.get('NIFTY'),
    banknifty: ltpData.get('BANKNIFTY'),
    finnifty: ltpData.get('FINNIFTY'),
    loading,
  };
}

// ==========================================
// HOOK: useSignal
// Fetch signal intelligence for a symbol (heavy - less frequent)
// ==========================================
export function useSignal(symbol: string) {
  const [signal, setSignal] = useState<SignalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch signal on mount
  useEffect(() => {
    if (!symbol) return;
    
    setLoading(true);
    setError(null);
    
    // Check cached signal first
    const cached = marketManager.getSignal(symbol);
    if (cached) {
      setSignal(cached);
      setLoading(false);
    }
    
    // Subscribe to signal updates (auto-refreshes every 3 min)
    const unsubscribe = marketManager.subscribeSignal(symbol, (data) => {
      setSignal(data);
      setLoading(false);
    });
    
    // Initial fetch
    marketManager.fetchSignal(symbol).then((data) => {
      if (data) {
        setSignal(data);
      } else {
        setError('Failed to fetch signal');
      }
      setLoading(false);
    });
    
    return () => {
      unsubscribe();
    };
  }, [symbol]);
  
  return { signal, loading, error };
}

// ==========================================
// HOOK: useMultipleSignals
// Fetch signals for multiple symbols
// ==========================================
export function useMultipleSignals(symbols: string[]) {
  const [signals, setSignals] = useState<Map<string, SignalData>>(new Map());
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (!symbols.length) return;
    
    setLoading(true);
    
    const unsubscribes: (() => void)[] = [];
    
    symbols.forEach(symbol => {
      const unsubscribe = marketManager.subscribeSignal(symbol, (data) => {
        setSignals(prev => {
          const newMap = new Map(prev);
          newMap.set(symbol, data);
          return newMap;
        });
        setLoading(false);
      });
      unsubscribes.push(unsubscribe);
      
      // Check cached
      const cached = marketManager.getSignal(symbol);
      if (cached) {
        setSignals(prev => {
          const newMap = new Map(prev);
          newMap.set(symbol, cached);
          return newMap;
        });
      }
    });
    
    // Fetch all signals initially
    Promise.all(symbols.map(s => marketManager.fetchSignal(s))).then(() => {
      setLoading(false);
    });
    
    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [symbols.join(',')]);
  
  return { signals, loading };
}

// ==========================================
// HOOK: useSLAlert
// SL Breach Alert (uses live LTP + stored SL value)
// ==========================================
export function useSLAlert(
  symbol: string,
  slPrice: number,
  direction: 'above' | 'below' = 'below',
  onBreach: (alert: AlertData) => void
) {
  const alertIdRef = useRef<string | null>(null);
  const callbackRef = useRef(onBreach);
  callbackRef.current = onBreach;
  
  useEffect(() => {
    if (!symbol || !slPrice || slPrice <= 0) return;
    
    const alertId = marketManager.addAlert({
      type: 'SL_BREACH',
      symbol,
      threshold: slPrice,
      direction,
      callback: (alert) => {
        if (Platform.OS !== 'web') {
          Vibration.vibrate([0, 500, 200, 500]);
        }
        callbackRef.current(alert);
      },
    });
    
    alertIdRef.current = alertId;
    
    return () => {
      if (alertIdRef.current) {
        marketManager.removeAlert(alertIdRef.current);
      }
    };
  }, [symbol, slPrice, direction]);
}

// ==========================================
// HOOK: useTargetAlert
// Target Proximity Alert (within 2%)
// ==========================================
export function useTargetAlert(
  symbol: string,
  targetPrice: number,
  onApproach: (alert: AlertData) => void
) {
  const alertIdRef = useRef<string | null>(null);
  const callbackRef = useRef(onApproach);
  callbackRef.current = onApproach;
  
  useEffect(() => {
    if (!symbol || !targetPrice || targetPrice <= 0) return;
    
    const alertId = marketManager.addAlert({
      type: 'TARGET_APPROACH',
      symbol,
      threshold: targetPrice,
      callback: (alert) => {
        if (Platform.OS !== 'web') {
          Vibration.vibrate(200);
        }
        callbackRef.current(alert);
      },
    });
    
    alertIdRef.current = alertId;
    
    return () => {
      if (alertIdRef.current) {
        marketManager.removeAlert(alertIdRef.current);
      }
    };
  }, [symbol, targetPrice]);
}

// ==========================================
// HOOK: useAbnormalMoveAlert
// High Impact Move Detection (based on LTP change %)
// ==========================================
export function useAbnormalMoveAlert(
  symbol: string,
  percentThreshold: number = 1.5,
  onMove: (alert: AlertData) => void
) {
  const alertIdRef = useRef<string | null>(null);
  const callbackRef = useRef(onMove);
  callbackRef.current = onMove;
  
  useEffect(() => {
    if (!symbol) return;
    
    const alertId = marketManager.addAlert({
      type: 'ABNORMAL_MOVE',
      symbol,
      threshold: percentThreshold,
      callback: (alert) => {
        if (Platform.OS !== 'web') {
          Vibration.vibrate([0, 300, 100, 300, 100, 300]);
        }
        callbackRef.current(alert);
      },
    });
    
    alertIdRef.current = alertId;
    
    return () => {
      if (alertIdRef.current) {
        marketManager.removeAlert(alertIdRef.current);
      }
    };
  }, [symbol, percentThreshold]);
}

// ==========================================
// HOOK: useGlobalAlerts
// Listen to all alerts globally
// ==========================================
export function useGlobalAlerts(onAlert: (alert: AlertData) => void) {
  const callbackRef = useRef(onAlert);
  callbackRef.current = onAlert;
  
  useEffect(() => {
    const unsubscribe = marketManager.onAlert((alert) => {
      callbackRef.current(alert);
    });
    return () => {
      unsubscribe();
    };
  }, []);
}

// ==========================================
// HOOK: usePosition
// Track a trade position for SL/Target alerts
// ==========================================
export function usePosition(position: TradePosition | null) {
  useEffect(() => {
    if (!position) return;
    
    marketManager.setPosition(position);
    
    return () => {
      marketManager.removePosition(position.symbol);
    };
  }, [position?.symbol, position?.entry, position?.sl, position?.target]);
}

// ==========================================
// HOOK: usePriceHighlight
// Track price change with visual highlighting
// ==========================================
export function usePriceHighlight(symbol: string, highlightDuration: number = 500) {
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceDirection, setPriceDirection] = useState<'up' | 'down' | null>(null);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const previousPriceRef = useRef<number | null>(null);
  
  useEffect(() => {
    if (!symbol) return;
    
    const unsubscribe = marketManager.subscribeLTP(symbol, (update) => {
      const newPrice = update.ltp;
      const prevPrice = previousPriceRef.current;
      
      setCurrentPrice(newPrice);
      
      if (prevPrice !== null && prevPrice !== newPrice) {
        setPriceDirection(newPrice > prevPrice ? 'up' : 'down');
        setIsHighlighted(true);
        
        setTimeout(() => {
          setIsHighlighted(false);
        }, highlightDuration);
      }
      
      previousPriceRef.current = newPrice;
    });
    
    return () => {
      unsubscribe();
    };
  }, [symbol, highlightDuration]);
  
  return {
    price: currentPrice,
    direction: priceDirection,
    isHighlighted,
    change: currentPrice && previousPriceRef.current 
      ? currentPrice - previousPriceRef.current 
      : 0,
  };
}

// ==========================================
// EXPORTS
// ==========================================
export default {
  useMarketConnection,
  useLTP,
  useMultipleLTP,
  useIndexLTP,
  useSignal,
  useMultipleSignals,
  useSLAlert,
  useTargetAlert,
  useAbnormalMoveAlert,
  useGlobalAlerts,
  usePosition,
  usePriceHighlight,
};
