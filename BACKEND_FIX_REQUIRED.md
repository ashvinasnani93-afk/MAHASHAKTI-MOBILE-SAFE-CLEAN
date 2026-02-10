# Backend Signal Route Fix Required

## Issue Identified

The signal endpoint is currently returning 404 because of a routing path duplication issue.

### Current Backend Setup (WRONG):

```javascript
// In server.js or main app file
app.use("/api/signal", signalRoutes);

// Inside signal.routes.js
router.post("/signal", ...);  // ❌ WRONG - adds extra /signal
```

This creates the endpoint: `POST /api/signal/signal` (double signal!)

### Mobile App Calls:

```
POST /api/signal  (without the duplicate /signal)
```

## Fix Required

### Option 1: Change the router path (RECOMMENDED)

In `signal.routes.js` (or wherever signal routes are defined):

**CHANGE FROM:**
```javascript
router.post("/signal", async (req, res) => {
  // handler code
});
```

**CHANGE TO:**
```javascript
router.post("/", async (req, res) => {
  // handler code
});
```

This will make the endpoint work as: `POST /api/signal`

### Option 2: Change the app.use path

Alternatively, in `server.js`:

**CHANGE FROM:**
```javascript
app.use("/api/signal", signalRoutes);
```

**CHANGE TO:**
```javascript
app.use("/api", signalRoutes);
```

And keep:
```javascript
router.post("/signal", ...);
```

## Mobile App Request Format

Once fixed, the mobile app will send:

```javascript
POST /api/signal
Content-Type: application/json

{
  "symbol": "NIFTY"  // Optional, can be empty for all signals
}
```

## Expected Response Format

The mobile app is ready to handle this response structure:

```json
[
  {
    "type": "STOCK",
    "symbol": "RELIANCE",
    "name": "Reliance Industries",
    "signal": "STRONG_BUY",
    "ltp": 1450.85,
    "entryPrice": 1445,
    "stopLoss": 1420,
    "target1": 1480,
    "target2": 1500,
    "timestamp": "2026-02-07T14:00:00.000Z"
  },
  {
    "type": "OPTION",
    "symbol": "NIFTY",
    "strike": 25650,
    "optionType": "CE",
    "signal": "BUY",
    "ltp": 180.35,
    "entryPrice": 175,
    "stopLoss": 160,
    "target1": 200,
    "target2": 220,
    "timestamp": "2026-02-07T14:00:00.000Z"
  }
]
```

## Signal Types Supported

- `BUY`
- `SELL`
- `STRONG_BUY`
- `STRONG_SELL`
- `WAIT`

## Testing After Fix

Once you make the backend change and redeploy:

```bash
# Test the endpoint
curl -X POST https://mahshakti-market-pro-production.up.railway.app/api/signal \
  -H "Content-Type: application/json" \
  -d '{}'

# Should return signal data instead of 404
```

## Mobile App Status

✅ Mobile app is already updated to use `POST /api/signal`
✅ Mobile app will automatically display signals once backend returns data
✅ No further mobile app changes needed

Once you fix the backend routing, the Signals screen will immediately start showing live trading signals!
