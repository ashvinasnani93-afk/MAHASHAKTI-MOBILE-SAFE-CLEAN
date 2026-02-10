// ==========================================
// SCANNER SERVICE
// Real Backend Integration (No Mocks)
// Uses: /api/signal/intel, /api/ltp, /api/option-chain
// ==========================================

const RAILWAY_BACKEND = 'https://mahshakti-market-pro-production.up.railway.app';

// Index symbols for scanning
const INDEX_SYMBOLS = ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY'];

// Stock symbols (limited for now - backend needs stock support)
const STOCK_SYMBOLS = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK'];

// ==========================================
// TYPES
// ==========================================
export interface ScannerIndexItem {
  id: string;
  symbol: string;
  ltp: number;
  change: number;
  percentChange: number;
  signal: string;
  confidence: string;
  trend: string;
  trendStrength: string;
  rsi: number;
  volatility: string;
  breakoutStatus: boolean;
  breakoutType?: string;
  volumeConfirmed: boolean;
  noTradeZone: boolean;
  noTradeReasons: string[];
  strengthTag: string;
  htfAligned: boolean;
  timestamp: string;
  // Filter tags
  isHighImpact: boolean;
  isBreakout: boolean;
  isVolumeSurge: boolean;
}

export interface ScannerOptionItem {
  id: string;
  symbol: string;
  strike: number;
  optionType: 'CE' | 'PE';
  ltp: number;
  change: number;
  percentMove: number;
  volume: number;
  oi: number;
  oiChange: number;
  oiChangePercent: number;
  ivChange?: number;
  blastTag: string;
  signal: string;
  timestamp: string;
  // Filter tags
  isHighImpact: boolean;
  isOIShift: boolean;
  isVolumeSurge: boolean;
}

export interface ScannerStockItem {
  id: string;
  symbol: string;
  name: string;
  ltp: number;
  change: number;
  percentMove: number;
  signal: string;
  confidence: string;
  breakoutConfirmed: boolean;
  volumeRatio: number;
  confidenceTag: string;
  isUpperCircuitTrap: boolean;
  timestamp: string;
  // Filter tags
  isHighImpact: boolean;
  isBreakout: boolean;
}

export type ScannerFilter = 'ALL' | 'HIGH_IMPACT' | 'BREAKOUT' | 'VOLUME_SURGE' | 'OI_SHIFT';

// ==========================================
// SCANNER SERVICE CLASS
// ==========================================
class ScannerService {
  private static instance: ScannerService;
  
  private constructor() {
    console.log('[Scanner] ScannerService initialized');
  }
  
  public static getInstance(): ScannerService {
    if (!ScannerService.instance) {
      ScannerService.instance = new ScannerService();
    }
    return ScannerService.instance;
  }
  
  // ==========================================
  // INDEX MOMENTUM SCANNER
  // ==========================================
  async scanIndexMomentum(): Promise<ScannerIndexItem[]> {
    const results: ScannerIndexItem[] = [];
    
    for (const symbol of INDEX_SYMBOLS) {
      try {
        // Get LTP first (fast)
        const ltpResponse = await fetch(`${RAILWAY_BACKEND}/api/ltp?symbol=${symbol}`);
        const ltpData = await ltpResponse.json();
        
        // Get Intel data (detailed)
        const intelResponse = await fetch(`${RAILWAY_BACKEND}/api/signal/intel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol, timeframe: '5m' }),
        });
        const intelData = await intelResponse.json();
        
        if (ltpData.status && intelData.status) {
          const intel = intelData.analysis?.intel || {};
          const breakoutInfo = intelData.analysis?.breakout || {};
          const volumeInfo = intelData.analysis?.volume || {};
          
          // Calculate change
          const ltp = ltpData.ltp || 0;
          const prevClose = ltpData.prevClose || ltpData.close || ltp;
          const change = ltp - prevClose;
          const percentChange = prevClose > 0 ? (change / prevClose) * 100 : 0;
          
          // Determine strength tag
          let strengthTag = 'MODERATE';
          if (intelData.signal === 'STRONG_BUY') strengthTag = 'STRONG_BUY';
          else if (intelData.signal === 'STRONG_SELL') strengthTag = 'STRONG_SELL';
          else if (intelData.signal === 'BUY' || intelData.signal === 'SELL') strengthTag = 'MODERATE';
          else strengthTag = 'WEAK';
          
          // Determine filter tags
          const isHighImpact = intelData.confidence === 'HIGH' || Math.abs(percentChange) >= 1.5;
          const isBreakout = breakoutInfo.breakout === true;
          const isVolumeSurge = volumeInfo.confirmed === true || (volumeInfo.ratio && volumeInfo.ratio >= 1.5);
          
          results.push({
            id: `idx_${symbol}_${Date.now()}`,
            symbol,
            ltp,
            change,
            percentChange,
            signal: intelData.signal || 'WAIT',
            confidence: intelData.confidence || 'NONE',
            trend: intel.trend || 'SIDEWAYS',
            trendStrength: intelData.analysis?.trend?.strength || 'WEAK',
            rsi: intel.rsi || 50,
            volatility: intel.volatility?.trim() || 'NORMAL',
            breakoutStatus: isBreakout,
            breakoutType: breakoutInfo.type,
            volumeConfirmed: isVolumeSurge,
            noTradeZone: intel.noTradeZone || false,
            noTradeReasons: intel.noTradeReasons || [],
            strengthTag,
            htfAligned: intel.htfAligned || false,
            timestamp: new Date().toISOString(),
            isHighImpact,
            isBreakout,
            isVolumeSurge,
          });
        }
      } catch (err: any) {
        console.error(`[Scanner] Index scan error for ${symbol}:`, err.message);
      }
    }
    
    // Sort by impact (high impact first, then by % change)
    return results.sort((a, b) => {
      if (a.isHighImpact !== b.isHighImpact) return a.isHighImpact ? -1 : 1;
      return Math.abs(b.percentChange) - Math.abs(a.percentChange);
    });
  }
  
  // ==========================================
  // OPTION BLAST SCANNER
  // ==========================================
  async scanOptionBlast(symbol: string = 'NIFTY'): Promise<ScannerOptionItem[]> {
    const results: ScannerOptionItem[] = [];
    
    try {
      const response = await fetch(`${RAILWAY_BACKEND}/api/option-chain?symbol=${symbol}`);
      const data = await response.json();
      
      if (data.status && data.calls && data.puts) {
        const spot = data.spot || 0;
        const atmStrike = Math.round(spot / 50) * 50; // Round to nearest 50
        
        // Scan calls for explosive moves
        for (const call of data.calls) {
          const strike = call.strike / 100; // API returns strike * 100
          const ltp = call.ltp || 0;
          const oi = call.oi || 0;
          const volume = call.volume || 0;
          const oiChange = call.oiChange || 0;
          
          // Calculate % move (estimate from strike distance)
          const intrinsicValue = Math.max(0, spot - strike);
          const timeValue = ltp - intrinsicValue;
          const percentMove = ltp > 0 ? ((ltp - timeValue) / ltp) * 100 : 0;
          
          // Determine blast tag
          let blastTag = 'NORMAL';
          const oiChangePercent = oi > 0 ? (oiChange / oi) * 100 : 0;
          
          if (Math.abs(oiChangePercent) > 20) blastTag = 'FULL_EXPLOSION';
          else if (Math.abs(oiChangePercent) > 10) blastTag = 'MOMENTUM_BURST';
          else if (Math.abs(oiChangePercent) > 5) blastTag = 'EARLY_BLAST';
          
          // Filter: Only include ATM and nearby strikes with activity
          if (Math.abs(strike - atmStrike) <= 500 && (volume > 100000 || Math.abs(oiChangePercent) > 5)) {
            results.push({
              id: `opt_${symbol}_${strike}_CE_${Date.now()}`,
              symbol,
              strike,
              optionType: 'CE',
              ltp,
              change: 0,
              percentMove,
              volume,
              oi,
              oiChange,
              oiChangePercent,
              blastTag,
              signal: oiChange > 0 ? 'BUY' : 'SELL',
              timestamp: new Date().toISOString(),
              isHighImpact: blastTag === 'FULL_EXPLOSION' || blastTag === 'MOMENTUM_BURST',
              isOIShift: Math.abs(oiChangePercent) > 10,
              isVolumeSurge: volume > 500000,
            });
          }
        }
        
        // Scan puts for explosive moves
        for (const put of data.puts) {
          const strike = put.strike / 100;
          const ltp = put.ltp || 0;
          const oi = put.oi || 0;
          const volume = put.volume || 0;
          const oiChange = put.oiChange || 0;
          const oiChangePercent = oi > 0 ? (oiChange / oi) * 100 : 0;
          
          let blastTag = 'NORMAL';
          if (Math.abs(oiChangePercent) > 20) blastTag = 'FULL_EXPLOSION';
          else if (Math.abs(oiChangePercent) > 10) blastTag = 'MOMENTUM_BURST';
          else if (Math.abs(oiChangePercent) > 5) blastTag = 'EARLY_BLAST';
          
          if (Math.abs(strike - atmStrike) <= 500 && (volume > 100000 || Math.abs(oiChangePercent) > 5)) {
            results.push({
              id: `opt_${symbol}_${strike}_PE_${Date.now()}`,
              symbol,
              strike,
              optionType: 'PE',
              ltp,
              change: 0,
              percentMove: 0,
              volume,
              oi,
              oiChange,
              oiChangePercent,
              blastTag,
              signal: oiChange > 0 ? 'SELL' : 'BUY',
              timestamp: new Date().toISOString(),
              isHighImpact: blastTag === 'FULL_EXPLOSION' || blastTag === 'MOMENTUM_BURST',
              isOIShift: Math.abs(oiChangePercent) > 10,
              isVolumeSurge: volume > 500000,
            });
          }
        }
      }
    } catch (err: any) {
      console.error(`[Scanner] Option scan error:`, err.message);
    }
    
    // Sort by impact
    return results.sort((a, b) => {
      if (a.isHighImpact !== b.isHighImpact) return a.isHighImpact ? -1 : 1;
      return Math.abs(b.oiChangePercent) - Math.abs(a.oiChangePercent);
    });
  }
  
  // ==========================================
  // STOCK MOMENTUM SCANNER
  // Note: Limited functionality - backend needs stock signal support
  // ==========================================
  async scanStockMomentum(): Promise<ScannerStockItem[]> {
    
    // Return empty with message - backend doesn't support stock signals yet
    // This shows "Engine Sync Pending" in UI
    return [];
  }
  
  // ==========================================
  // APPLY FILTERS
  // ==========================================
  filterResults<T extends { isHighImpact: boolean; isBreakout?: boolean; isVolumeSurge?: boolean; isOIShift?: boolean }>(
    items: T[],
    filter: ScannerFilter
  ): T[] {
    switch (filter) {
      case 'HIGH_IMPACT':
        return items.filter(item => item.isHighImpact);
      case 'BREAKOUT':
        return items.filter(item => item.isBreakout === true);
      case 'VOLUME_SURGE':
        return items.filter(item => item.isVolumeSurge === true);
      case 'OI_SHIFT':
        return items.filter(item => item.isOIShift === true);
      case 'ALL':
      default:
        return items;
    }
  }
}

// ==========================================
// SINGLETON EXPORT
// ==========================================
export const scannerService = ScannerService.getInstance();
export default scannerService;
