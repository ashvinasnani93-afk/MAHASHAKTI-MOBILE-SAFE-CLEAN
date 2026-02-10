# MAHASHAKTI BACKEND - STOCK LTP FIX

## 📦 FILES TO DEPLOY

### 1️⃣ Replace: `/services/angel/angelApi.service.js`
**Source:** `angelApi.service.FIXED.js`

**Key Changes:**
- Line 280-310: Added `-EQ` suffix fallback for stock symbols
- `RELIANCE` → tries `RELIANCE-EQ` automatically
- Also tries BSE if NSE fails

### 2️⃣ Replace: `/optionchain.service.js` (Root level)
**Source:** `optionchain.service.FIXED.js`

**Key Changes:**
- Line 210-240: Improved `getLtpFromSymbol()` with better logging
- Relies on fixed `getLtpData()` for automatic -EQ resolution

---

## 🔧 DEPLOYMENT STEPS

```bash
# Step 1: Backup current files
cp services/angel/angelApi.service.js services/angel/angelApi.service.BACKUP.js
cp optionchain.service.js optionchain.service.BACKUP.js

# Step 2: Replace with fixed versions
# Copy contents from:
# - angelApi.service.FIXED.js → services/angel/angelApi.service.js
# - optionchain.service.FIXED.js → optionchain.service.js

# Step 3: Commit and push
git add .
git commit -m "fix: Stock LTP resolution with -EQ suffix"
git push origin main

# Step 4: Railway auto-deploys on push
```

---

## ✅ TEST AFTER DEPLOYMENT

```bash
# Test 1: Index (should work - baseline)
curl "https://your-railway-url/api/option-chain?symbol=FINNIFTY"

# Test 2: Stock (was broken, should now work)
curl "https://your-railway-url/api/option-chain?symbol=RELIANCE"

# Test 3: Another stock
curl "https://your-railway-url/api/option-chain?symbol=TCS"
```

**Expected Result for RELIANCE:**
```json
{
  "status": true,
  "symbol": "RELIANCE",
  "type": "STOCK",
  "spot": 1234.50,        // ← Was null before
  "atmStrike": 1240,      // ← Was null before
  "totalStrikes": 45,
  "chain": { ... }
}
```

---

## 📝 CHANGE SUMMARY

| File | Change | Impact |
|------|--------|--------|
| `angelApi.service.js` | Added `-EQ` suffix fallback | Stock tokens now resolve |
| `optionchain.service.js` | Better logging, relies on fixed getLtpData | Stock spot prices work |

**Root Cause:** Angel One Master stores stock symbols as `RELIANCE-EQ`, not `RELIANCE`.

**Fix:** Auto-append `-EQ` when direct lookup fails.

---

## ⚠️ NO BREAKING CHANGES

- Index option chains: ✅ Unchanged
- Commodity option chains: ✅ Unchanged  
- Signal engine: ✅ Unchanged
- Safety rules: ✅ Unchanged
- All existing functionality: ✅ Preserved
