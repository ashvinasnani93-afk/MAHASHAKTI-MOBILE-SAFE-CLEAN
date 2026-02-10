// ==========================================
// SIGNAL INTEL ROUTES - INTELLIGENCE MODE
// MAHASHAKTI MARKET PRO
// Full candle-based institutional signal
// Endpoint: POST /api/signal/intel
// ==========================================

const express = require("express");
const router = express.Router();

// Candle & Indicator Services
const { fetchCandles, extractOHLCV, getLatestFromCandles } = require("../services/angel/angelCandles.service");
const { calculateAllIndicators } = require("../services/indicators.service");

// EXISTING Services - NO MODIFICATION
const { buildEngineData } = require("../services/marketFeed.service");
const { finalDecision } = require("../signalDecision.service");
const { applySafety } = require("../signalSafety.service");
const { getVixSafetyNote } = require("../signalVix.service");

// ==========================================
// CANDLE CACHE (10 second TTL)
// ==========================================
const candleCache = new Map();
const CACHE_TTL = 10 * 1000; // 10 seconds

function getCachedCandles(cacheKey) {
  const cached = candleCache.get(cacheKey);
  if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
    console.log(`[INTEL] ✅ Cache hit for: ${cacheKey}`);
    return cached.data;
  }
  return null;
}

function setCachedCandles(cacheKey, data) {
  candleCache.set(cacheKey, {
    data: data,
    timestamp: Date.now()
  });
  
  // Clean old entries (prevent memory leak)
  if (candleCache.size > 50) {
    const oldestKey = candleCache.keys().next().value;
    candleCache.delete(oldestKey);
  }
}

// ==========================================
// TIMEFRAME MAPPING
// ==========================================
const TIMEFRAME_MAP = {
  "1m": "ONE_MINUTE",
  "3m": "THREE_MINUTE",
  "5m": "FIVE_MINUTE",
  "10m": "TEN_MINUTE",
  "15m": "FIFTEEN_MINUTE",
  "30m": "THIRTY_MINUTE",
  "1h": "ONE_HOUR",
  "1d": "ONE_DAY"
};

// ===============================
// POST /api/signal/intel
// Full Intelligence Mode
// ===============================
router.post("/", async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { symbol, timeframe = "5m" } = req.body;

    // =====================================
    // STEP 1: INPUT VALIDATION
    // =====================================
    if (!symbol) {
      return res.status(400).json({
        status: false,
        signal: "WAIT",
        confidence: "NONE",
        reason: "Symbol is required",
        mode: "INTELLIGENCE"
      });
    }

    const upperSymbol = symbol.toUpperCase();
    const interval = TIMEFRAME_MAP[timeframe] || "FIVE_MINUTE";
    const cacheKey = `${upperSymbol}_${interval}`;

    console.log(`[INTEL] 🧠 Processing: ${upperSymbol} @ ${timeframe}`);

    // =====================================
    // STEP 2: CHECK CACHE
    // =====================================
    let candleResult = getCachedCandles(cacheKey);
    
    if (!candleResult) {
      // =====================================
      // STEP 3: FETCH CANDLES (Single API Call)
      // Max 100 candles, default 5m timeframe
      // =====================================
      candleResult = await fetchCandles(upperSymbol, interval, 100);
      
      if (candleResult && candleResult.success) {
        setCachedCandles(cacheKey, candleResult);
      }
    }

    // =====================================
    // STEP 4: FALLBACK ON FAILURE
    // Return WAIT, no crash
    // =====================================
    if (!candleResult || !candleResult.success || candleResult.candles.length < 50) {
      console.log(`[INTEL] ⚠️ Candle fetch failed, returning WAIT`);
      
      return res.json({
        status: false,
        signal: "WAIT",
        confidence: "NONE",
        reason: candleResult?.error || "Unable to fetch candle data - market may be closed",
        analysis: null,
        notes: {
          fallback: true,
          error: candleResult?.error
        },
        symbol: upperSymbol,
        timestamp: new Date().toISOString(),
        mode: "INTELLIGENCE"
      });
    }

    // =====================================
    // STEP 5: EXTRACT OHLCV DATA
    // =====================================
    const ohlcv = extractOHLCV(candleResult.candles);
    const latestCandle = getLatestFromCandles(candleResult.candles);

    // =====================================
    // STEP 6: CALCULATE ALL INDICATORS
    // EMA20, EMA50, RSI, ATR + derived metrics
    // =====================================
    const indicatorResult = calculateAllIndicators(ohlcv);

    if (!indicatorResult || !indicatorResult.success) {
      console.log(`[INTEL] ⚠️ Indicator calculation failed`);
      
      return res.json({
        status: false,
        signal: "WAIT",
        confidence: "NONE",
        reason: indicatorResult?.error || "Indicator calculation failed",
        analysis: null,
        notes: null,
        symbol: upperSymbol,
        timestamp: new Date().toISOString(),
        mode: "INTELLIGENCE"
      });
    }

    const ind = indicatorResult.indicators;

    // =====================================
    // STEP 7: BUILD ENGINE DATA
    // Feed indicators to existing decision engine
    // =====================================
    const engineData = buildEngineData({
      symbol: upperSymbol,
      
      // Price data from latest candle
      open: latestCandle.open,
      high: latestCandle.high,
      low: latestCandle.low,
      close: latestCandle.close,
      prevClose: ohlcv.closes.length > 1 ? ohlcv.closes[ohlcv.closes.length - 2] : null,
      
      // Calculated indicators
      ema20: ind.ema20,
      ema50: ind.ema50,
      rsi: ind.rsi,
      
      // Volume
      volume: latestCandle.volume,
      avgVolume: ohlcv.volumes.reduce((a, b) => a + b, 0) / ohlcv.volumes.length,
      
      // Range levels
      rangeHigh: Math.max(...ohlcv.highs.slice(-20)),
      rangeLow: Math.min(...ohlcv.lows.slice(-20)),
      
      // History arrays
      closes: ohlcv.closes,
      highs: ohlcv.highs,
      lows: ohlcv.lows,
      volumes: ohlcv.volumes,
      
      // Context (can be overridden by request body)
      isResultDay: req.body.isResultDay || false,
      isExpiryDay: req.body.isExpiryDay || false,
      tradeCountToday: req.body.tradeCountToday || 0,
      tradeType: req.body.tradeType || "INTRADAY",
      vix: req.body.vix || null
    });

    // =====================================
    // STEP 8: RUN DECISION ENGINE
    // Uses EXISTING finalDecision - NO CHANGES
    // =====================================
    const result = finalDecision(engineData);

    // =====================================
    // STEP 9: APPLY SAFETY LAYER
    // Uses EXISTING applySafety - NO CHANGES
    // =====================================
    const safetyContext = {
      isResultDay: req.body.isResultDay || false,
      isExpiryDay: req.body.isExpiryDay || false,
      tradeCountToday: req.body.tradeCountToday || 0,
      tradeType: req.body.tradeType || "INTRADAY",
      vix: req.body.vix || null
    };

    const safeResult = applySafety(result, safetyContext);

    // =====================================
    // STEP 10: VIX LAYER
    // Uses EXISTING getVixSafetyNote - NO CHANGES
    // =====================================
    const vixNote = getVixSafetyNote(req.body.vix);

    // =====================================
    // STEP 11: CALCULATE EXECUTION TIME
    // =====================================
    const executionTime = Date.now() - startTime;

    console.log(`[INTEL] ✅ ${upperSymbol}: ${safeResult.signal} (${result.confidence}) in ${executionTime}ms`);

    // =====================================
    // STEP 12: RETURN RESPONSE
    // SAME FORMAT AS SIMPLE MODE
    // =====================================
    return res.json({
      status: true,
      symbol: upperSymbol,
      signal: safeResult.signal,
      confidence: result.confidence,
      reason: result.reason,
      analysis: {
        ...result.analysis,
        // Add intelligence-specific data
        intel: {
          ema20: ind.ema20,
          ema50: ind.ema50,
          rsi: ind.rsi,
          atr: ind.atr,
          trend: ind.trend,
          trendStrength: ind.trendStrength,
          volatility: ind.volatility,
          htfAligned: ind.htfAligned,
          noTradeZone: ind.noTradeZone,
          noTradeReasons: ind.noTradeReasons,
          volumeConfirmed: ind.volumeConfirmed,
          breakout: ind.breakout,
          breakoutType: ind.breakoutType
        }
      },
      notes: {
        ...result.notes,
        vix: vixNote,
        safety: safeResult.warnings || [],
        timeframe: timeframe,
        candleCount: candleResult.candleCount,
        executionTime: `${executionTime}ms`,
        cached: getCachedCandles(cacheKey) !== null
      },
      timestamp: new Date().toISOString(),
      mode: "INTELLIGENCE"
    });

  } catch (err) {
    const executionTime = Date.now() - startTime;
    console.error(`[INTEL] ❌ Error: ${err.message}`);

    return res.status(500).json({
      status: false,
      signal: "WAIT",
      confidence: "NONE",
      reason: "Intelligence engine error",
      analysis: null,
      notes: {
        error: err.message,
        executionTime: `${executionTime}ms`
      },
      symbol: req.body?.symbol || "UNKNOWN",
      timestamp: new Date().toISOString(),
      mode: "INTELLIGENCE"
    });
  }
});

// ===============================
// GET /api/signal/intel/health
// Health check endpoint
// ===============================
router.get("/health", (req, res) => {
  return res.json({
    status: "ok",
    service: "Signal Intelligence Engine",
    version: "1.0.0",
    cacheSize: candleCache.size,
    cacheTTL: `${CACHE_TTL / 1000}s`,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
