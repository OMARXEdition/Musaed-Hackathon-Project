require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { openAuthDatabase } = require('./services/auth');
const { createAuthRouter } = require('./routes/auth');
const { createSessionMiddleware } = require('./middleware/session');
const { createProgressRouter } = require('./routes/progress');
const { createAdminRouter } = require('./routes/admin');

function createApp({ dbPath = process.env.DATABASE_PATH || process.env.DB_PATH || path.join(__dirname, 'data/musaed.sqlite') } = {}) {
  const app = express();
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
  const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  const db = openAuthDatabase(dbPath);
  app.locals.db = db;
  app.use(cors({ origin: frontendOrigin, credentials: true }));
  const sessionMiddleware = createSessionMiddleware(db, frontendOrigin);
  app.use('/api/admin', createAdminRouter(db, sessionMiddleware));
  app.use('/api/progress', createProgressRouter(db, sessionMiddleware));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', require('./routes/health'));
  app.use('/api', require('./routes/lessons'));
  app.use('/api', require('./routes/chat'));
  app.use('/api/auth', createAuthRouter(db, frontendOrigin, sessionMiddleware));
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 5000;
  createApp().listen(port, () => console.log(`Backend running on port ${port}`));
}

module.exports = { createApp };
