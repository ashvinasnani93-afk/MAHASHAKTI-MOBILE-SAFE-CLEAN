// ==========================================
// LTP UPDATER HOOK
// Real-time LTP updates for paper trades
// Uses real backend API, NO mock data
// ==========================================

import { useEffect, useRef, useCallback } from 'react';
import { usePaperTradeStore } from '../store/paperTradeStore';
import apiService from '../../../services/api.service';

const LTP_UPDATE_INTERVAL = 5000; // 5 seconds - as per spec

export const useLTPUpdater = () => {
  const updateMultipleLTP = usePaperTradeStore((state) => state.updateMultipleLTP);
  const getOpenPositions = usePaperTradeStore((state) => state.getOpenPositions);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUpdatingRef = useRef(false);
  
  // Fetch LTP for all open positions
  const fetchLTPs = useCallback(async () => {
    // Prevent concurrent updates
    if (isUpdatingRef.current) return;
    
    const openPositions = getOpenPositions();
    if (openPositions.length === 0) return;
    
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    abortControllerRef.current = new AbortController();
    isUpdatingRef.current = true;
    
    try {
      // Get unique symbols
      const uniqueSymbols = [...new Set(openPositions.map(p => p.symbol))];
      
      // Fetch LTPs in parallel
      const ltpPromises = uniqueSymbols.map(async (symbol) => {
        try {
          const response = await apiService.getLTP(symbol);
          return { symbol, ltp: response?.ltp || response?.data?.ltp };
        } catch (error) {
          console.log(`[LTP] Failed to fetch ${symbol}:`, error);
          return null;
        }
      });
      
      const results = await Promise.all(ltpPromises);
      const validResults = results.filter(Boolean) as { symbol: string; ltp: number }[];
      
      // Create symbol -> LTP map
      const ltpMap = new Map(validResults.map(r => [r.symbol, r.ltp]));
      
      // Map trades to updates
      const updates = openPositions
        .filter(p => ltpMap.has(p.symbol))
        .map(p => ({
          tradeId: p.id,
          ltp: ltpMap.get(p.symbol)!,
        }));
      
      if (updates.length > 0) {
        updateMultipleLTP(updates);
        console.log(`[LTP] Updated ${updates.length} positions`);
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('[LTP] Update error:', error);
      }
    } finally {
      isUpdatingRef.current = false;
    }
  }, [getOpenPositions, updateMultipleLTP]);
  
  // Start periodic updates
  const startUpdates = useCallback(() => {
    // Initial fetch
    fetchLTPs();
    
    // Setup interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    intervalRef.current = setInterval(fetchLTPs, LTP_UPDATE_INTERVAL);
    console.log('[LTP] Started periodic updates (5s interval)');
  }, [fetchLTPs]);
  
  // Stop updates
  const stopUpdates = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    console.log('[LTP] Stopped periodic updates');
  }, []);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopUpdates();
    };
  }, [stopUpdates]);
  
  return {
    startUpdates,
    stopUpdates,
    fetchLTPs,
  };
};
