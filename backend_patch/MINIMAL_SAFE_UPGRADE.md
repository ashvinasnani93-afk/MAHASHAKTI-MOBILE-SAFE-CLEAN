# MAHASHAKTI BACKEND - MINIMAL SAFE UPGRADE

## 🛡️ LOCKED FILES (NO CHANGES)
- ❌ `signalDecision.service.js`
- ❌ `signalSafety.service.js`  
- ❌ `signalVix.service.js`
- ❌ `marketFeed.service.js`
- ❌ `routes/signal.routes.js` (keep exactly as is)

---

## ✅ ALLOWED CHANGES

### 1️⃣ PATCH: `optionchain.service.js` (Commodity Spot Fix)

**Location:** Find the spot price fetch section (around line 90-100)

**What to add:** See `COMMODITY_SPOT_PATCH.js`

**Summary:** Add MCX underlying token subscription before ATM calculation

**Required import at top:**
```javascript
const { getCommodityToken, loadCommodityMaster, getLtpData } = require("./services/angel/angelApi.service");
```

---

### 2️⃣ NEW FILE: `services/angel/angelCandles.service.js`

**Purpose:** Fetch historical candles from Angel One

**Copy from:** `/app/backend_patch/services/angel/angelCandles.service.js`

---

### 3️⃣ NEW FILE: `services/indicators.service.js`

**Purpose:** Calculate EMA, RSI, ATR

**Copy from:** `/app/backend_patch/services/indicators.service.js`

---

### 4️⃣ NEW FILE: `routes/signal.intel.routes.js`

**Purpose:** Intelligence signal route

**Copy from:** `/app/backend_patch/routes/signal.intel.routes.NEW.js`

---

### 5️⃣ ADD TO `server.js` (2 lines only)

```javascript
// ADD THIS IMPORT (after existing signal route import)
const signalIntelRoutes = require("./routes/signal.intel.routes");

// ADD THIS ROUTE (after existing /api/signal)
app.use("/api/signal/intel", signalIntelRoutes);
```

**⚠️ DO NOT modify existing `/api/signal` registration**

---

## 📊 ENDPOINT STRUCTURE AFTER UPGRADE

| Endpoint | Mode | Logic |
|----------|------|-------|
| `POST /api/signal` | SIMPLE | Existing (unchanged) |
| `POST /api/signal/simple` | SIMPLE | Same as above |
| `POST /api/signal/intel` | INTELLIGENCE | New candle-based |

---

## 🧪 TEST COMMANDS

```bash
# Test 1: Existing simple signal (must work exactly as before)
curl -X POST https://your-url/api/signal \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NIFTY"}'

# Test 2: New intelligence signal
curl -X POST https://your-url/api/signal/intel \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NIFTY", "timeframe": "5m"}'

# Test 3: Commodity option chain (spot fix)
curl "https://your-url/api/option-chain?symbol=GOLD"
curl "https://your-url/api/option-chain?symbol=CRUDEOIL"
```

---

## ✅ CONFIRMATION CHECKLIST

| Item | Status |
|------|--------|
| signalDecision.service.js unchanged | ✅ |
| applySafety() unchanged | ✅ |
| VIX logic unchanged | ✅ |
| STRONG BUY scoring unchanged | ✅ |
| Existing /api/signal unchanged | ✅ |
| Only patch + new files | ✅ |
| No architecture rewiring | ✅ |

---

## 📁 FILES TO DEPLOY

```
/services/angel/angelCandles.service.js     (NEW)
/services/indicators.service.js             (NEW)
/routes/signal.intel.routes.js              (NEW)
/optionchain.service.js                     (PATCH only)
/server.js                                  (ADD 2 lines only)
```
