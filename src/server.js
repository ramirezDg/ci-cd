const express = require('express');
const path = require('path');
const pkg = require('../package.json');

const app = express();

// Serve the frontend dashboard at /ui
app.use('/ui', express.static(path.join(__dirname, '..', 'public')));

const PORT = process.env.PORT || 3000;
const APP_ENV = process.env.APP_ENV || 'undefined';
const VERSION = process.env.VERSION || pkg.version || '1.0.0';

app.get('/', (_req, res) => {
  res.json({
    message: `Hello from ${APP_ENV}`,
    env: APP_ENV,
    version: VERSION,
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.get('/version', (_req, res) => {
  res.json({ version: VERSION, node: process.version });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} in ${APP_ENV} mode`);
  });
}

module.exports = app;
