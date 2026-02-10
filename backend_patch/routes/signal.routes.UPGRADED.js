// ==========================================
// SIGNAL ROUTES - UPGRADED VERSION
// MAHASHAKTI MARKET PRO
// Signal Intelligence Engine
// Returns: signal, confidence, volatility,
//          htfAlignment, noTradeZone, overtradeBlocked, reason
// ==========================================

const express = require("express");
const router = express.Router();

const { fetchCandles, extractOHLCV, getLatestFromCandles } = require("../services/angel/angelCandles.service");
const { calculateAllIndicators } = require("../services/indicators.service");

// ===============================
// POST /api/signal
// ===============================
router.post("/", async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { symbol } = req.body;

    // =====================================
    // STEP 1: INPUT VALIDATION
    // =====================================
    if (!symbol) {
      return res.status(400).json({
        signal: "WAIT",
        confidence: "LOW",
        volatility: "NORMAL",
        htfAlignment: false,
        noTradeZone: true,
        overtradeBlocked: false,
        reason: "Symbol is required"
      });
    }

    console.log(`[SIGNAL] Processing request for: ${symbol}`);

    // =====================================
    // STEP 2: FETCH CANDLES (Single API Call)
    // 100 candles, 15-minute timeframe
    // =====================================
    const candleResult = await fetchCandles(symbol, "FIFTEEN_MINUTE", 100);

    if (!candleResult.success || candleResult.candles.length < 50) {
      console.log(`[SIGNAL] ❌ Candle fetch failed: ${candleResult.error}`);
      
      return res.json({
        signal: "WAIT",
        confidence: "LOW",
        volatility: "NORMAL",
        htfAlignment: false,
        noTradeZone: true,
        overtradeBlocked: false,
        reason: candleResult.error || "Unable to fetch market data"
      });
    }

    // =====================================
    // STEP 3: EXTRACT OHLCV DATA
    // =====================================
    const ohlcv = extractOHLCV(candleResult.candles);
    const latestCandle = getLatestFromCandles(candleResult.candles);

    // =====================================
    // STEP 4: CALCULATE ALL INDICATORS
    // EMA20, EMA50, RSI, ATR + derived metrics
    // =====================================
    const indicatorResult = calculateAllIndicators(ohlcv);

    if (!indicatorResult.success) {
      console.log(`[SIGNAL] ❌ Indicator calculation failed: ${indicatorResult.error}`);
      
      return res.json({
        signal: "WAIT",
        confidence: "LOW",
        volatility: "NORMAL",
        htfAlignment: false,
        noTradeZone: true,
        overtradeBlocked: false,
        reason: indicatorResult.error || "Indicator calculation failed"
      });
    }

    const ind = indicatorResult.indicators;

    // =====================================
    // STEP 5: SIGNAL GENERATION LOGIC
    // =====================================
    let signal = "WAIT";
    let reason = "No clear trading opportunity";

    // NO TRADE ZONE - Block all signals
    if (ind.noTradeZone) {
      signal = "WAIT";
      reason = `No Trade Zone: ${ind.noTradeReasons.join(", ")}`;
    }
    // STRONG BUY CONDITIONS
    else if (
      ind.trend === "UPTREND" &&
      ind.trendStrength === "STRONG" &&
      ind.htfAligned &&
      ind.volumeConfirmed &&
      ind.breakout &&
      ind.breakoutType === "BULLISH"
    ) {
      signal = "BUY";
      reason = "Strong uptrend + HTF aligned + volume breakout";
    }
    // NORMAL BUY CONDITIONS
    else if (
      ind.trend === "UPTREND" &&
      ind.htfAligned &&
      (ind.volumeConfirmed || ind.breakout)
    ) {
      signal = "BUY";
      reason = "Uptrend with HTF alignment and confirmation";
    }
    // STRONG SELL CONDITIONS
    else if (
      ind.trend === "DOWNTREND" &&
      ind.trendStrength === "STRONG" &&
      ind.htfAligned &&
      ind.volumeConfirmed &&
      ind.breakout &&
      ind.breakoutType === "BEARISH"
    ) {
      signal = "SELL";
      reason = "Strong downtrend + HTF aligned + volume breakdown";
    }
    // NORMAL SELL CONDITIONS
    else if (
      ind.trend === "DOWNTREND" &&
      ind.htfAligned &&
      (ind.volumeConfirmed || ind.breakout)
    ) {
      signal = "SELL";
      reason = "Downtrend with HTF alignment and confirmation";
    }
    // SIDEWAYS / NO SIGNAL
    else if (ind.trend === "SIDEWAYS") {
      signal = "WAIT";
      reason = "Market is sideways - no clear direction";
    }
    // WEAK SETUP
    else {
      signal = "WAIT";
      reason = "Setup incomplete - waiting for confirmation";
    }

    // =====================================
    // STEP 6: CONFIDENCE ADJUSTMENT
    // Downgrade confidence if conditions are weak
    // =====================================
    let confidence = ind.confidence;

    // Downgrade if volatility is extreme
    if (ind.volatility === "EXTREME" && confidence === "HIGH") {
      confidence = "MEDIUM";
      reason += " (High volatility - reduced confidence)";
    }

    // Downgrade if no volume confirmation
    if (!ind.volumeConfirmed && confidence === "HIGH") {
      confidence = "MEDIUM";
    }

    // =====================================
    // STEP 7: CALCULATE EXECUTION TIME
    // =====================================
    const executionTime = Date.now() - startTime;

    console.log(`[SIGNAL] ✅ ${symbol}: ${signal} (${confidence}) in ${executionTime}ms`);

    // =====================================
    // STEP 8: RETURN FINAL RESPONSE
    // Exact contract as specified
    // =====================================
    return res.json({
      signal: signal,
      confidence: confidence,
      volatility: ind.volatility,
      htfAlignment: ind.htfAligned,
      noTradeZone: ind.noTradeZone,
      overtradeBlocked: false,
      reason: reason,
      
      // Debug info (optional - remove in production if needed)
      _debug: {
        symbol: symbol,
        candleCount: candleResult.candleCount,
        indicators: {
          ema20: ind.ema20,
          ema50: ind.ema50,
          rsi: ind.rsi,
          atr: ind.atr,
          trend: ind.trend,
          trendStrength: ind.trendStrength,
          volumeConfirmed: ind.volumeConfirmed,
          breakout: ind.breakout,
          breakoutType: ind.breakoutType
        },
        executionTime: `${executionTime}ms`
      }
    });

  } catch (err) {
    const executionTime = Date.now() - startTime;
    console.error(`[SIGNAL] ❌ Error: ${err.message}`);

    return res.status(500).json({
      signal: "WAIT",
      confidence: "LOW",
      volatility: "NORMAL",
      htfAlignment: false,
      noTradeZone: true,
      overtradeBlocked: false,
      reason: "Signal engine error",
      _debug: {
        error: err.message,
        executionTime: `${executionTime}ms`
      }
    });
  }
});

// ===============================
// GET /api/signal/health
// Health check endpoint
// ===============================
router.get("/health", (req, res) => {
  return res.json({
    status: "ok",
    service: "Signal Intelligence Engine",
    version: "2.0.0",
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
