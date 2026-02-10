// ==========================================
// ANGEL CANDLES SERVICE
// MAHASHAKTI MARKET PRO
// Fetches historical candle data from Angel One
// ==========================================

const axios = require("axios");

const BASE_URL = "https://apiconnect.angelone.in";

// Token mapping for indices
const INDEX_TOKENS = {
  NIFTY: { token: "99926000", exchange: "NSE", symbol: "Nifty 50" },
  BANKNIFTY: { token: "99926009", exchange: "NSE", symbol: "Nifty Bank" },
  FINNIFTY: { token: "99926037", exchange: "NSE", symbol: "Nifty Fin Service" },
  SENSEX: { token: "99919000", exchange: "BSE", symbol: "SENSEX" },
  MIDCPNIFTY: { token: "99926074", exchange: "NSE", symbol: "NIFTY MID SELECT" }
};

// ==========================================
// GET COMMON HEADERS
// ==========================================
function getHeaders() {
  const session = global.angelSession || {};
  
  return {
    Authorization: `Bearer ${session.jwtToken}`,
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-UserType": "USER",
    "X-SourceID": "WEB",
    "X-ClientLocalIP": "127.0.0.1",
    "X-ClientPublicIP": "106.51.71.158",
    "X-MACAddress": "00:00:00:00:00:00",
    "X-PrivateKey": session.apiKey
  };
}

// ==========================================
// FORMAT DATE FOR ANGEL API
// ==========================================
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// ==========================================
// GET INDEX TOKEN INFO
// ==========================================
function getIndexInfo(symbol) {
  const upperSymbol = symbol.toUpperCase().replace(/\s+/g, "");
  
  // Direct match
  if (INDEX_TOKENS[upperSymbol]) {
    return INDEX_TOKENS[upperSymbol];
  }
  
  // Partial match
  for (const [key, value] of Object.entries(INDEX_TOKENS)) {
    if (upperSymbol.includes(key) || key.includes(upperSymbol)) {
      return value;
    }
  }
  
  return null;
}

// ==========================================
// FETCH HISTORICAL CANDLES
// Single API call, returns 100 candles (15min)
// ==========================================
async function fetchCandles(symbol, interval = "FIFTEEN_MINUTE", count = 100) {
  const startTime = Date.now();
  
  try {
    console.log(`[CANDLES] Fetching ${count} candles for ${symbol} (${interval})`);
    
    // Get token info
    const indexInfo = getIndexInfo(symbol);
    
    if (!indexInfo) {
      console.log(`[CANDLES] ❌ Unknown symbol: ${symbol}`);
      return {
        success: false,
        error: `Unknown symbol: ${symbol}`,
        candles: []
      };
    }
    
    // Calculate date range (last 5 trading days for 100 candles of 15min)
    const toDate = new Date();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 7); // 7 days back to ensure enough candles
    
    const payload = {
      exchange: indexInfo.exchange,
      symboltoken: indexInfo.token,
      interval: interval,
      fromdate: formatDate(fromDate),
      todate: formatDate(toDate)
    };
    
    console.log(`[CANDLES] Request: ${JSON.stringify(payload)}`);
    
    const response = await axios.post(
      `${BASE_URL}/rest/secure/angelbroking/historical/v1/getCandleData`,
      payload,
      {
        headers: getHeaders(),
        timeout: 10000
      }
    );
    
    const executionTime = Date.now() - startTime;
    
    if (response.data && response.data.status === true && response.data.data) {
      const rawCandles = response.data.data;
      
      // Take last 'count' candles
      const candles = rawCandles.slice(-count).map(candle => ({
        timestamp: candle[0],
        open: parseFloat(candle[1]),
        high: parseFloat(candle[2]),
        low: parseFloat(candle[3]),
        close: parseFloat(candle[4]),
        volume: parseInt(candle[5], 10)
      }));
      
      console.log(`[CANDLES] ✅ Fetched ${candles.length} candles in ${executionTime}ms`);
      
      return {
        success: true,
        symbol: symbol,
        exchange: indexInfo.exchange,
        token: indexInfo.token,
        interval: interval,
        candleCount: candles.length,
        candles: candles,
        executionTime: executionTime
      };
    }
    
    console.log(`[CANDLES] ❌ API Error:`, response.data?.message);
    
    return {
      success: false,
      error: response.data?.message || "Failed to fetch candles",
      candles: [],
      executionTime: Date.now() - startTime
    };
    
  } catch (err) {
    const executionTime = Date.now() - startTime;
    console.error(`[CANDLES] ❌ Error: ${err.message}`);
    
    return {
      success: false,
      error: err.message,
      candles: [],
      executionTime: executionTime
    };
  }
}

// ==========================================
// EXTRACT OHLCV ARRAYS FROM CANDLES
// ==========================================
function extractOHLCV(candles) {
  if (!candles || !Array.isArray(candles) || candles.length === 0) {
    return {
      opens: [],
      highs: [],
      lows: [],
      closes: [],
      volumes: [],
      timestamps: []
    };
  }
  
  return {
    opens: candles.map(c => c.open),
    highs: candles.map(c => c.high),
    lows: candles.map(c => c.low),
    closes: candles.map(c => c.close),
    volumes: candles.map(c => c.volume),
    timestamps: candles.map(c => c.timestamp)
  };
}

// ==========================================
// GET LATEST CANDLE DATA WITH LTP
// ==========================================
function getLatestFromCandles(candles) {
  if (!candles || candles.length === 0) {
    return null;
  }
  
  const latest = candles[candles.length - 1];
  
  return {
    ltp: latest.close,
    open: latest.open,
    high: latest.high,
    low: latest.low,
    close: latest.close,
    volume: latest.volume,
    timestamp: latest.timestamp
  };
}

// ==========================================
// EXPORTS
// ==========================================
module.exports = {
  fetchCandles,
  extractOHLCV,
  getLatestFromCandles,
  getIndexInfo,
  INDEX_TOKENS
};
