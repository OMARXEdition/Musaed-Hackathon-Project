const session = require('express-session');

class SqliteSessionStore extends session.Store {
  constructor(db) {
    super();
    db.exec(`CREATE TABLE IF NOT EXISTS auth_sessions (
      sid TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL
    )`);
    this.read = db.prepare('SELECT data FROM auth_sessions WHERE sid = ? AND expires > ?');
    this.write = db.prepare(`INSERT INTO auth_sessions VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires = excluded.expires`);
    this.remove = db.prepare('DELETE FROM auth_sessions WHERE sid = ?');
    this.prune = db.prepare('DELETE FROM auth_sessions WHERE expires <= ?');
  }

  get(sid, done) {
    let value;
    try {
      const row = this.read.get(sid, Date.now());
      value = row ? JSON.parse(row.data) : null;
    } catch (err) { return done(err); }
    done(null, value);
  }

  set(sid, value, done) {
    try {
      this.prune.run(Date.now());
      this.write.run(sid, JSON.stringify(value), new Date(value.cookie.expires).getTime());
    } catch (err) { return done(err); }
    done(null);
  }

  destroy(sid, done) {
    try { this.remove.run(sid); } catch (err) { return done(err); }
    done(null);
  }
}

module.exports = SqliteSessionStore;
