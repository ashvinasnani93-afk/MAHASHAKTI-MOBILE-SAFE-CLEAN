// ==========================================
// WEBSOCKET HOOKS (Stub)
// Using REST polling instead of WebSocket
// See useMarketData.ts for actual implementation
// ==========================================

import { useState } from 'react';

/**
 * Stub hook for price change
 * Actual implementation uses REST polling via useMarketData
 */
export function usePriceChange(token: string) {
  const [state] = useState({
    price: 0,
    direction: 'flat' as 'up' | 'down' | 'flat',
    isHighlighted: false,
    change: 0,
  });
  
  return state;
}

/**
 * Stub hook for WebSocket connection
 * Not used - REST polling is primary method
 */
export function useWebSocketConnection() {
  return {
    isConnected: false,
    status: 'REST_POLLING' as const,
  };
}
