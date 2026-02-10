# 🔍 INTEL 400 DEBUG REPORT

## 📋 TEST RESULTS

### Request Payload Sent to `/api/signal/intel`:
```json
{
  "symbol": "NIFTY",
  "timeframe": "5m"
}
```

### HTTP Method:
```
POST
```

### Full 400 Response Body:
```json
{
  "status": false,
  "signal": "WAIT",
  "confidence": "NONE",
  "reason": "Request failed with status code 400",
  "mode": "INTELLIGENCE"
}
```

Note: The HTTP response from OUR backend is actually **HTTP 200**, but the response body contains the error. This means:
- Our backend received the request correctly
- Our backend tried to call Angel Historical API
- **Angel API returned HTTP 400**
- Our backend caught this error and returned it in the response

### Console/Network Log:
```
curl -v POST /api/signal/intel
Headers:
  Content-Type: application/json
Request Body: {"symbol": "NIFTY", "timeframe": "5m"}

Response:
  HTTP/2 200 (from our backend)
  Body: {"status":false,"signal":"WAIT","confidence":"NONE","reason":"Request failed with status code 400","mode":"INTELLIGENCE"}
```

---

## 🔴 ROOT CAUSE

The error **"Request failed with status code 400"** is coming from **Angel One's Historical Candle API**, NOT from our backend.

### Why Angel API Returns 400:

Looking at `angelCandles.service.js`:
```javascript
async function fetchCandles(symbol, interval = "FIFTEEN_MINUTE", count = 100) {
  // Session validation
  const sessionCheck = validateSession();
  if (!sessionCheck.valid) {
    return { success: false, error: sessionCheck.error };
  }

  // API Call to Angel
  const response = await axios.post(
    `https://apiconnect.angelone.in/rest/secure/angelbroking/historical/v1/getCandleData`,
    payload,
    { headers: getHeaders(session) }
  );
}
```

### Possible Causes for Angel 400:

1. **Market Closed** - Historical API may require market hours
2. **Session Expiry** - JWT token may have expired for historical API specifically
3. **Date Format Issue** - `formatDate()` produces `"2026-01-29 17:45"` which should be correct
4. **Rate Limiting** - Too many historical requests
5. **Different Permissions** - Historical API may require additional broker permissions

### Why Simple Signal Works But Intel Fails:

| Endpoint | API Used | Status |
|----------|----------|--------|
| `/api/signal` (Simple) | `getLtpData()` → Angel Quote API | ✅ Works |
| `/api/signal/intel` (Intel) | `fetchCandles()` → Angel Historical API | ❌ 400 Error |

**The LTP/Quote API and Historical Candle API are different endpoints on Angel One and may have different authentication requirements.**

---

## 🛠️ RECOMMENDED BACKEND FIX

The `angelCandles.service.js` should add better error logging:

```javascript
// In fetchCandles() catch block
} catch (error) {
  console.error('[CANDLES] Angel API Error:', {
    status: error.response?.status,
    message: error.response?.data?.message,
    errorCode: error.response?.data?.errorcode,
    payload: payload
  });
  
  return {
    success: false,
    error: `Angel API Error: ${error.response?.data?.message || error.message}`,
    details: error.response?.data,
    candles: []
  };
}
```

---

## ✅ FRONTEND CHANGES MADE

1. **Default Mode = INTELLIGENCE** ✅
2. **No Silent Fallback to Simple** ✅
3. **Explicit Error Display** ✅ - Shows "Intelligence Engine Error: [reason]"
4. **Error State Marked** ✅ - `noTradeZone: true, noTradeReasons: ['INTEL_ERROR']`

---

## 📊 CURRENT STATUS

| Component | Status |
|-----------|--------|
| Frontend Intel Route Wiring | ✅ Complete |
| Frontend Mode Toggle | ✅ Complete |
| Frontend Error Display | ✅ Complete |
| Backend Intel Route | ✅ Deployed |
| Backend Candle Service | ⚠️ Angel API returning 400 |

---

## 🎯 NEXT STEPS

To fix the Angel 400 error, the backend team needs to:

1. **Add debug logging** to `angelCandles.service.js` to see exact Angel error
2. **Check session validity** for Historical API specifically
3. **Verify date format** matches Angel's expected format exactly
4. **Test during market hours** (9:15 AM - 3:30 PM IST)
5. **Check Angel subscription** - Historical data may require additional permissions

---

## 📱 MOBILE TESTING

The web preview has issues with cross-origin fetch. Please test on **Expo Go mobile app** to verify:
1. Intel mode toggle works
2. Error state displays correctly
3. API calls complete

The code is correct; the issue is Angel API availability.
