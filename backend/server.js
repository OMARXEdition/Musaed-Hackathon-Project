require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { openAuthDatabase } = require('./services/auth');
const { createAuthRouter } = require('./routes/auth');
const { createSessionMiddleware } = require('./middleware/authSession');
const { createChatRouter } = require('./routes/chat');

function createApp({ dbPath = process.env.DATABASE_PATH || process.env.DB_PATH || path.join(__dirname, 'data/musaed.sqlite') } = {}) {
  const app = express();
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
  const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  const db = openAuthDatabase(dbPath);
  const sessions = createSessionMiddleware(db);
  app.locals.db = db;
  app.use(cors({ origin: frontendOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', require('./routes/health'));
  app.use('/api', require('./routes/lessons'));
  app.use('/api/chat', sessions, createChatRouter(db, frontendOrigin));
  app.use('/api/auth', sessions, createAuthRouter(db, frontendOrigin));
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 5000;
  createApp().listen(port, () => console.log(`Backend running on port ${port}`));
}

module.exports = { createApp };
