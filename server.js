require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./src/database');
const authRoutes = require('./src/routes/auth');
const appRoutes = require('./src/routes/app');
const { requestId } = require('./src/middleware/requestId');
const { securityHeaders } = require('./src/middleware/securityHeaders');
const { errorHandler } = require('./src/middleware/errorHandler');
const { createLogger } = require('./src/utils/logger');
const { createShutdownHandler } = require('./src/utils/shutdown');

const app = express();
const logger = createLogger();
app.disable('x-powered-by');
app.use(requestId());
app.use(securityHeaders());
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'EventEase API' }));
app.get('/api/health/ready', (req, res) => {
  try {
    db.prepare('SELECT 1 AS ok').get();
    return res.json({ status: 'ready', database: 'connected' });
  } catch (error) {
    logger.error('Readiness check failed', { message: error.message, requestId: req.requestId });
    return res.status(503).json({ status: 'not_ready', database: 'unavailable' });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api', appRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
app.use(errorHandler({ logger }));
const port = Number(process.env.PORT) || 4200;
const httpServer = app.listen(port, () => logger.info('EventEase server started', { port }));
const shutdown = createShutdownHandler({ server: httpServer, db, logger });
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
