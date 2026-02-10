// ==========================================
// SERVER.JS - ROUTE REGISTRATION UPDATE
// Add this to your existing server.js
// ==========================================

// EXISTING IMPORTS (keep as is)
// const express = require("express");
// const cors = require("cors");
// ... other imports

// ==========================================
// ADD THESE NEW IMPORTS
// ==========================================
const signalRoutes = require("./routes/signal.routes");
const signalIntelRoutes = require("./routes/signal.intel.routes");

// ==========================================
// ROUTE REGISTRATION
// Replace your existing signal route with this
// ==========================================

// Signal Routes - Dual Mode
app.use("/api/signal", signalRoutes);        // handles /api/signal and /api/signal/simple
app.use("/api/signal/intel", signalIntelRoutes);  // handles /api/signal/intel

// ==========================================
// FULL EXAMPLE (if you need reference)
// ==========================================
/*
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Import routes
const ltpRoutes = require("./routes/ltp.routes");
const optionChainRoutes = require("./routes/optionChain.routes");
const signalRoutes = require("./routes/signal.routes");
const signalIntelRoutes = require("./routes/signal.intel.routes");

// Register routes
app.use("/api/ltp", ltpRoutes);
app.use("/api/option-chain", optionChainRoutes);
app.use("/api/signal", signalRoutes);
app.use("/api/signal/intel", signalIntelRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
*/
