const { onRequest } = require('firebase-functions/v2/https');
const { app, initializeServices } = require('./server');

let initPromise;

function ensureInitialized() {
  if (!initPromise) {
    initPromise = initializeServices();
  }
  return initPromise;
}

exports.api = onRequest({ region: 'asia-south1' }, async (req, res) => {
  try {
    await ensureInitialized();
    return app(req, res);
  } catch (error) {
    console.error('Function initialization failed:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Backend initialization failed',
      error: error.message
    });
  }
});
