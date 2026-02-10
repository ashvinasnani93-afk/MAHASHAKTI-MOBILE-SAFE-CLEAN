# 🔧 ANGEL API COMPLIANCE FIX

## 🔴 ROOT CAUSE IDENTIFIED

The current `angelCandles.service.js` has **TWO critical issues**:

### Issue 1: Date Format Uses UTC Instead of IST

**Current Code (WRONG):**
```javascript
function formatDate(date) {
  return date.toISOString().slice(0, 16).replace("T", " ");
}
```

**Problem:** `toISOString()` returns UTC time. Angel API expects **IST (Indian Standard Time)**.

Example:
- Server time (UTC): `2026-02-08 12:00`
- Expected (IST): `2026-02-08 17:30`
- Sent (Wrong): `2026-02-08 12:00`

### Issue 2: Missing Header Values

**Current Code (RISKY):**
```javascript
"X-ClientPublicIP": process.env.ANGEL_PUBLIC_IP,   // Could be undefined
"X-MACAddress": process.env.ANGEL_MAC_ADDRESS,     // Could be undefined
```

**Problem:** If env vars not set, headers become `undefined` which Angel may reject.

---

## ✅ CORRECTED CODE

### Replace `formatDate` Function:

```javascript
// ==========================================
// FORMAT DATE - IST Timezone Required
// Angel API expects dates in Indian Standard Time
// Format: "YYYY-MM-DD HH:MM"
// ==========================================
function formatDate(date) {
  // Convert to IST (UTC+5:30)
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffset);
  
  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(istDate.getUTCDate()).padStart(2, "0");
  const hours = String(istDate.getUTCHours()).padStart(2, "0");
  const minutes = String(istDate.getUTCMinutes()).padStart(2, "0");
  
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}
```

### Replace `getHeaders` Function:

```javascript
function getHeaders(session) {
  return {
    Authorization: `Bearer ${session.jwtToken}`,
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-UserType": "USER",
    "X-SourceID": "WEB",
    "X-ClientLocalIP": process.env.ANGEL_LOCAL_IP || "127.0.0.1",
    "X-ClientPublicIP": process.env.ANGEL_PUBLIC_IP || "106.51.71.158",
    "X-MACAddress": process.env.ANGEL_MAC_ADDRESS || "00:00:00:00:00:00",
    "X-PrivateKey": session.apiKey
  };
}
```

---

## 📋 FINAL PAYLOAD FORMAT (As Per Angel Documentation)

```json
{
  "exchange": "NSE",
  "symboltoken": "99926000",
  "interval": "FIVE_MINUTE",
  "fromdate": "2026-02-01 09:15",
  "todate": "2026-02-08 15:30"
}
```

**Required Fields:**
| Field | Type | Description | Example |
|-------|------|-------------|---------|
| exchange | string | Exchange code | "NSE", "BSE" |
| symboltoken | string | Numeric token from master | "99926000" |
| interval | string | Valid interval enum | "FIVE_MINUTE" |
| fromdate | string | Start date in IST | "2026-02-01 09:15" |
| todate | string | End date in IST | "2026-02-08 15:30" |

**Valid Intervals:**
- `ONE_MINUTE` (max 30 days)
- `THREE_MINUTE` (max 60 days)
- `FIVE_MINUTE` (max 90 days)
- `TEN_MINUTE` (max 90 days)
- `FIFTEEN_MINUTE` (max 180 days)
- `ONE_DAY` (max 365 days)

**Index Symbol Tokens:**
| Symbol | Token | Exchange |
|--------|-------|----------|
| NIFTY | 99926000 | NSE |
| BANKNIFTY | 99926009 | NSE |
| FINNIFTY | 99926037 | NSE |
| MIDCPNIFTY | 99926074 | NSE |
| SENSEX | 99919000 | BSE |

---

## 🔧 DEPLOYMENT STEPS

### Step 1: Update `services/angel/angelCandles.service.js`

Replace the entire file with the corrected version from:
`/app/backend_patch/services/angel/angelCandles.service.COMPLIANT.js`

### Step 2: Add Environment Variables (if not set)

```bash
# .env or Railway environment
ANGEL_LOCAL_IP=127.0.0.1
ANGEL_PUBLIC_IP=106.51.71.158
ANGEL_MAC_ADDRESS=00:00:00:00:00:00
```

### Step 3: Deploy to Railway

```bash
git add services/angel/angelCandles.service.js
git commit -m "fix: Angel Historical API compliance - IST timezone"
git push origin main
```

### Step 4: Test Endpoint

```bash
curl -X POST https://your-railway-url/api/signal/intel \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NIFTY", "timeframe": "5m"}'
```

---

## ✅ EXPECTED SUCCESS RESPONSE

```json
{
  "status": true,
  "symbol": "NIFTY",
  "signal": "WAIT",
  "confidence": "MEDIUM",
  "reason": "Market sideways - no clear direction",
  "analysis": {
    "intel": {
      "ema20": 22450.50,
      "ema50": 22380.25,
      "rsi": 52.3,
      "atr": 125.5,
      "trend": "SIDEWAYS",
      "volatility": "NORMAL",
      "htfAligned": false,
      "noTradeZone": false
    }
  },
  "notes": {
    "timeframe": "5m",
    "candleCount": 100,
    "execTime": "287ms"
  },
  "timestamp": "2026-02-08T17:30:00.000Z",
  "mode": "INTELLIGENCE"
}
```

---

## 📝 SUMMARY

| Issue | Status |
|-------|--------|
| Date format (UTC→IST) | 🔧 FIX PROVIDED |
| Header defaults | 🔧 FIX PROVIDED |
| Interval validation | ✅ Already correct |
| Symbol tokens | ✅ Already correct |
| Request structure | ✅ Already correct |

**The fix requires deploying the corrected `angelCandles.service.js` to the Railway backend.**
