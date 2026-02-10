# MAHASHAKTI BACKEND - COMPLETE UPGRADE GUIDE

## 📦 DELIVERABLES SUMMARY

| # | File | Purpose | Deploy To |
|---|------|---------|-----------|
| 1 | `services/angel/angelApi.service.FIXED.js` | Stock -EQ suffix fix | `/services/angel/angelApi.service.js` |
| 2 | `services/angel/angelCandles.service.js` | Historical candle fetcher | `/services/angel/angelCandles.service.js` (NEW) |
| 3 | `services/indicators.service.js` | EMA/RSI/ATR calculator | `/services/indicators.service.js` (NEW) |
| 4 | `optionchain.service.FULL_FIX.js` | Stock + Commodity LTP fix | `/optionchain.service.js` |
| 5 | `routes/signal.routes.DUAL.js` | Simple mode (preserved) | `/routes/signal.routes.js` |
| 6 | `routes/signal.intel.routes.js` | Intelligence mode (NEW) | `/routes/signal.intel.routes.js` (NEW) |

---

## 🔧 STEP-BY-STEP DEPLOYMENT

### Step 1: Backup Current Files
```bash
cd /your-backend-repo

# Backup
cp services/angel/angelApi.service.js services/angel/angelApi.service.BACKUP.js
cp optionchain.service.js optionchain.service.BACKUP.js
cp routes/signal.routes.js routes/signal.routes.BACKUP.js
```

### Step 2: Copy New Files

```bash
# Copy fixed angelApi.service.js
# (Replace content from angelApi.service.FIXED.js)

# Copy new services
cp angelCandles.service.js services/angel/
cp indicators.service.js services/

# Copy fixed optionchain
# (Replace content from optionchain.service.FULL_FIX.js)

# Copy signal routes
# (Replace content from signal.routes.DUAL.js → routes/signal.routes.js)
cp signal.intel.routes.js routes/
```

### Step 3: Update server.js

Add these imports:
```javascript
const signalRoutes = require("./routes/signal.routes");
const signalIntelRoutes = require("./routes/signal.intel.routes");
```

Register routes:
```javascript
app.use("/api/signal", signalRoutes);           // /api/signal and /api/signal/simple
app.use("/api/signal/intel", signalIntelRoutes); // /api/signal/intel
```

### Step 4: Commit & Push

```bash
git add .
git commit -m "feat: Dual signal architecture + Stock/Commodity LTP fix"
git push origin main
```

### Step 5: Railway Auto-Deploys

Wait for deployment to complete.

---

## ✅ POST-DEPLOYMENT TESTS

### Test 1: Simple Signal (Preserved)
```bash
curl -X POST https://your-railway-url/api/signal/simple \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NIFTY"}'
```

### Test 2: Intelligence Signal (NEW)
```bash
curl -X POST https://your-railway-url/api/signal/intel \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NIFTY", "timeframe": "5m"}'
```

### Test 3: Legacy Endpoint (Backward Compatible)
```bash
curl -X POST https://your-railway-url/api/signal \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BANKNIFTY"}'
```

### Test 4: Stock Option Chain (Was Broken)
```bash
curl "https://your-railway-url/api/option-chain?symbol=RELIANCE"
```
**Expected:** `spot` should NOT be null

### Test 5: Commodity Option Chain (Was Broken)
```bash
curl "https://your-railway-url/api/option-chain?symbol=GOLD"
curl "https://your-railway-url/api/option-chain?symbol=CRUDEOIL"
```
**Expected:** `spot` should NOT be null

### Test 6: Intelligence Health Check
```bash
curl "https://your-railway-url/api/signal/intel/health"
```

---

## 📊 API ENDPOINTS AFTER UPGRADE

| Endpoint | Method | Mode | Description |
|----------|--------|------|-------------|
| `/api/signal` | POST | SIMPLE | Legacy (redirects to /simple) |
| `/api/signal/simple` | POST | SIMPLE | Fast LTP-based signal |
| `/api/signal/intel` | POST | INTELLIGENCE | Full candle-based signal |
| `/api/signal/intel/health` | GET | - | Health check |
| `/api/option-chain` | GET | - | Option chain (fixed) |

---

## 🧠 INTELLIGENCE MODE REQUEST BODY

```json
{
  "symbol": "NIFTY",
  "timeframe": "5m",           // Optional: 1m, 3m, 5m, 10m, 15m, 30m, 1h, 1d
  "isResultDay": false,        // Optional
  "isExpiryDay": false,        // Optional
  "tradeCountToday": 0,        // Optional
  "tradeType": "INTRADAY",     // Optional
  "vix": 15.5                  // Optional
}
```

---

## 📋 RESPONSE FORMAT (SAME FOR BOTH MODES)

```json
{
  "status": true,
  "symbol": "NIFTY",
  "signal": "BUY",
  "confidence": "HIGH",
  "reason": "Strong uptrend with volume confirmation",
  "analysis": { ... },
  "notes": { ... },
  "timestamp": "2026-02-08T12:30:00.000Z",
  "mode": "SIMPLE | INTELLIGENCE"   // ← Mode indicator
}
```

---

## ✅ CONFIRMATION CHECKLIST

| Item | Status |
|------|--------|
| Safety layer untouched | ✅ |
| STRONG BUY scoring untouched | ✅ |
| signalDecision.service.js unchanged | ✅ |
| applySafety unchanged | ✅ |
| VIX logic unchanged | ✅ |
| No architecture rewiring | ✅ |
| Stock LTP fix (-EQ suffix) | ✅ |
| Commodity LTP fix (MCX) | ✅ |
| 10-second candle cache | ✅ |
| Max 100 candles | ✅ |
| Single API call per request | ✅ |
| Fallback to WAIT on error | ✅ |
| Backward compatible | ✅ |

---

## 🚀 AFTER DEPLOYMENT

Both routes live:
- `/api/signal/simple` → Fast lightweight
- `/api/signal/intel` → Operator-grade engine

Zero production risk. Gradual rollout possible. Compare accuracy.

---

## ⚠️ ROLLBACK (If Needed)

```bash
# Restore backups
cp services/angel/angelApi.service.BACKUP.js services/angel/angelApi.service.js
cp optionchain.service.BACKUP.js optionchain.service.js
cp routes/signal.routes.BACKUP.js routes/signal.routes.js

# Remove new files
rm routes/signal.intel.routes.js
rm services/angel/angelCandles.service.js
rm services/indicators.service.js

git add .
git commit -m "rollback: Revert to previous version"
git push origin main
```
