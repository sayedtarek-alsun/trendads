'use strict';
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || '';
const useSsl = /supabase|neon|render|amazonaws/i.test(connectionString) || process.env.PGSSL === 'on';

const pool = new Pool({
  connectionString,
  ssl: process.env.PGSSL === 'off' ? false : (useSsl ? { rejectUnauthorized: false } : false),
  max: Number(process.env.PG_POOL_MAX || 5),
  idleTimeoutMillis: 30000,
});

async function q(text, params) {
  const res = await pool.query(text, params);
  return res;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'publisher',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  verify_token TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS earnings_daily (
  id SERIAL PRIMARY KEY,
  site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  revenue_piastres BIGINT NOT NULL DEFAULT 0,
  UNIQUE (site_id, day)
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_piastres BIGINT NOT NULL,
  method TEXT NOT NULL,
  account TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS sites_user_idx ON sites(user_id);
CREATE INDEX IF NOT EXISTS earnings_site_day_idx ON earnings_daily(site_id, day);
CREATE INDEX IF NOT EXISTS withdrawals_user_idx ON withdrawals(user_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS content_type TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS site_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_visits TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS goal_piastres BIGINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_method TEXT;

CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal TEXT NOT NULL,
  daily_budget_piastres BIGINT NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  max_cpa_piastres BIGINT,
  country TEXT,
  language TEXT,
  age_range TEXT,
  interests TEXT,
  ad_title TEXT,
  ad_description TEXT,
  ad_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS campaign_daily (
  id SERIAL PRIMARY KEY,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  cost_piastres BIGINT NOT NULL DEFAULT 0,
  UNIQUE (campaign_id, day)
);

CREATE INDEX IF NOT EXISTS campaigns_user_idx ON campaigns(user_id);
CREATE INDEX IF NOT EXISTS campaign_daily_idx ON campaign_daily(campaign_id, day);

`;

async function initDb() {
  await pool.query(SCHEMA);
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return;
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash(password, 10);
  const existing = await q('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount === 0) {
    await q(
      "INSERT INTO users (name, email, password_hash, role, status) VALUES ($1, $2, $3, 'admin', 'active')",
      ['إدارة TrendAds', email, hash]
    );
    console.log('[db] admin account created');
  } else {
    await q("UPDATE users SET password_hash = $1, role = 'admin', status = 'active' WHERE email = $2", [hash, email]);
    console.log('[db] admin account refreshed');
  }
}

module.exports = { pool, q, initDb, seedAdmin };
