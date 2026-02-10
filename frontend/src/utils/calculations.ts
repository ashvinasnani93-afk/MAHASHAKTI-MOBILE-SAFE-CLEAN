// ==========================================
// CALCULATION UTILITIES
// Reusable calculation functions
// ==========================================

/**
 * Calculate price change and percent change
 * @param current - Current price (LTP)
 * @param previous - Previous close price
 * @returns Object with change and percentChange
 */
export function calculatePriceChange(current: number, previous: number | null | undefined): {
  change: number;
  percentChange: number;
} {
  const prevClose = previous || current;
  const change = current - prevClose;
  const percentChange = prevClose !== 0 ? ((change / prevClose) * 100) : 0;
  
  return { change, percentChange };
}

/**
 * Format volume to readable string (K, M, B)
 * @param volume - Volume number
 * @returns Formatted string
 */
export function formatVolume(volume: number | null | undefined): string {
  if (!volume || volume === 0) return 'N/A';
  
  if (volume >= 1000000000) {
    return (volume / 1000000000).toFixed(2) + 'B';
  }
  if (volume >= 1000000) {
    return (volume / 1000000).toFixed(2) + 'M';
  }
  if (volume >= 1000) {
    return (volume / 1000).toFixed(0) + 'K';
  }
  return volume.toString();
}

/**
 * Format number to price string with 2 decimals
 * @param price - Price number
 * @returns Formatted price string
 */
export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return '0.00';
  return price.toFixed(2);
}

/**
 * Generate unique ID for signal
 * @param symbol - Symbol name
 * @param type - Signal type
 * @param timestamp - ISO timestamp string
 * @returns Unique ID string
 */
export function generateSignalId(symbol: string, type: string, timestamp: string): string {
  return `${symbol}-${type}-${timestamp}`;
}
