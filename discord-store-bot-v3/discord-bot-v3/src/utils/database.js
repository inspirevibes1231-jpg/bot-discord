const Database = require('better-sqlite3');
const path = require('path');
const fs   = require('fs');

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'bot.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  -- מוצרים (ניהול דינמי)
  CREATE TABLE IF NOT EXISTS products (
    id           TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    description  TEXT,
    price        INTEGER NOT NULL,
    delivery     TEXT,
    category_log TEXT,
    in_stock     INTEGER DEFAULT 1,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- טיקטים
  CREATE TABLE IF NOT EXISTS tickets (
    id           TEXT PRIMARY KEY,
    channel_id   TEXT,
    user_id      TEXT,
    product_id   TEXT,
    status       TEXT DEFAULT 'open',
    transcript   TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now')),
    closed_at    INTEGER,
    closed_by    TEXT
  );

  -- עסקאות (נרשמות בסגירת טיקט)
  CREATE TABLE IF NOT EXISTS transactions (
    id           TEXT PRIMARY KEY,
    ticket_id    TEXT,
    user_id      TEXT,
    product_id   TEXT,
    amount       INTEGER NOT NULL,
    details      TEXT,
    customer_name TEXT,
    payment_method TEXT,
    status       TEXT DEFAULT 'completed',
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- הזמנות
  CREATE TABLE IF NOT EXISTS orders (
    id           TEXT PRIMARY KEY,
    user_id      TEXT,
    product_id   TEXT,
    price        INTEGER,
    status       TEXT DEFAULT 'pending',
    notes        TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- ביקורות
  CREATE TABLE IF NOT EXISTS reviews (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      TEXT,
    product_id   TEXT,
    transaction_id TEXT,
    stars        INTEGER,
    comment      TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- הגרלות
  CREATE TABLE IF NOT EXISTS giveaways (
    id           TEXT PRIMARY KEY,
    channel_id   TEXT,
    message_id   TEXT,
    prize        TEXT,
    winners      INTEGER DEFAULT 1,
    host_id      TEXT,
    ends_at      INTEGER,
    ended        INTEGER DEFAULT 0,
    participants TEXT DEFAULT '[]'
  );

  -- מודרייישן
  CREATE TABLE IF NOT EXISTS mod_cases (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id     TEXT,
    user_id      TEXT,
    mod_id       TEXT,
    action       TEXT,
    reason       TEXT,
    duration     TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- אזהרות
  CREATE TABLE IF NOT EXISTS warnings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id     TEXT,
    user_id      TEXT,
    mod_id       TEXT,
    reason       TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- בלאקליסט
  CREATE TABLE IF NOT EXISTS blacklist (
    user_id      TEXT PRIMARY KEY,
    reason       TEXT,
    added_by     TEXT,
    added_at     INTEGER DEFAULT (strftime('%s','now'))
  );

  -- אימות
  CREATE TABLE IF NOT EXISTS verify_tokens (
    token        TEXT PRIMARY KEY,
    user_id      TEXT,
    guild_id     TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now')),
    used         INTEGER DEFAULT 0
  );

  -- Embeds
  CREATE TABLE IF NOT EXISTS embeds (
    id           TEXT PRIMARY KEY,
    guild_id     TEXT,
    channel_id   TEXT,
    message_id   TEXT,
    data         TEXT,
    created_by   TEXT,
    created_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  -- ממתינים לביקורת (קיבלו תפקיד pendingReview)
  CREATE TABLE IF NOT EXISTS pending_reviews (
    user_id       TEXT PRIMARY KEY,
    transaction_id TEXT,
    product_id    TEXT,
    expires_at    INTEGER
  );
`);

module.exports = db;
