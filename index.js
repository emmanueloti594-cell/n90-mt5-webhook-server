const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 10000; // Render default port is usually 10000

// Middleware
app.use(cors());
app.use(express.json()); // Correctly parses incoming application/json requests
app.use(morgan('combined')); // Structured server logging

// Health Check Endpoint (useful for Render liveness/readiness probes)
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ONLINE',
    service: 'Ninety-90 MT5 Webhook Bridge',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

/**
 * POST /webhook
 * Endpoint to swallow and process live MetaTrader 5 trading signals.
 */
app.post('/webhook', (req, res) => {
  try {
    const payload = req.body;

    // Validate if the body is a valid JSON object
    if (!payload || Object.keys(payload).length === 0) {
      console.warn('[WEBHOOK WARNING] Received empty or invalid body payload.');
      return res.status(400).json({
        success: false,
        error: 'Invalid JSON payload. Payload must not be empty.'
      });
    }

    console.log('====================================================');
    console.log(`[MT5 SIGNAL RECEIVED] Time: ${new Date().toISOString()}`);
    console.log('====================================================');
    console.log(JSON.stringify(payload, null, 2));
    console.log('====================================================');

    // Destructure expected MT5 payload values for clean log visualization
    const { symbol, action, entry, sl, tp, volume, magic } = payload;
    if (symbol && action) {
      console.log(`>>> Vector Match: ${action} ${volume || 0.01} lots of ${symbol} | Entry: ${entry || 'Market'} | SL: ${sl || 'N/A'} | TP: ${tp || 'N/A'} | Magic: ${magic || 0}`);
    }

    // Return success to the MT5 Expert Advisor to acknowledge receipt
    return res.status(200).json({
      success: true,
      receivedAt: new Date().toISOString(),
      message: 'Signal successfully received and logged.'
    });

  } catch (error) {
    console.error('[WEBHOOK EXCEPTION] Failed to parse or route trading signal:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error processing payload.'
    });
  }
});

// Error handling middleware to prevent server crashes on bad requests
app.use((err, req, res, next) => {
  console.error('[UNHANDLED ERROR]', err);
  res.status(500).json({
    success: false,
    error: 'An unexpected exception occurred.'
  });
});

// Start listening
app.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`Ninety-90 MT5 Webhook server listening on port ${PORT}`);
  console.log(`Target endpoint: POST http://localhost:${PORT}/webhook`);
  console.log(`====================================================`);
});
