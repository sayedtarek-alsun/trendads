'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieSession = require('cookie-session');
const bcrypt = require('bcryptjs');
const { q, initDb, seedAdmin } = require('./db');
const V = require('./views');
const A = require('./views-ads');

const app = express();
const PORT = process.env.PORT || 10000;
const IS_PROD = process.env.NODE_ENV === 'production' || !!process.env.RENDER;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: IS_PROD ? '10m' : 0 }));

app.use(
  cookieSession({
    name: 'ta_session',
    keys: [process.env.SESSION_SECRET || 'dev-only-secret-change-me'],
    maxAge: 30 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    overwrite: true,
  })
);

// simple same-origin guard for state-changing requests
app.use((req, res, next) => {
  if (req.method === 'POST') {
    const origin = req.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== req.get('host')) {
          return res.status(403).send('طلب غير مسموح.');
        }
      } catch (e) {
        return res.status(403).send('طلب غير مسموح.');
      }
    }
  }
  next();
});

// current user
app.use(async (req, res, next) => {
  try {
    req.user = null;
    if (req.session && req.session.uid) {
      const r = await q('SELECT id, name, email, phone, role, status, content_type, country, goal_piastres, payout_method FROM users WHERE id = $1', [req.session.uid]);
      if (r.rowCount && r.rows[0].status === 'active') req.user = r.rows[0];
      else req.session = null;
    }
    next();
  } catch (e) {
    next(e);
  }
});

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'admin') return '/admin';
  if (user.role === 'advertiser') return '/advertise/dashboard';
  return '/dashboard';
}

function requireUser(req, res, next) {
  if (!req.user) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  if (req.user.role !== 'publisher') return res.redirect(homeFor(req.user));
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.redirect('/admin/login');
  if (req.user.role !== 'admin') return res.redirect('/dashboard');
  next();
}

/* ---------- helpers ---------- */

const loginAttempts = new Map();
function throttleKey(email) {
  return String(email || '').toLowerCase();
}
function isThrottled(email) {
  const rec = loginAttempts.get(throttleKey(email));
  if (!rec) return false;
  if (Date.now() > rec.until) {
    loginAttempts.delete(throttleKey(email));
    return false;
  }
  return rec.count >= 8;
}
function noteFailure(email) {
  const k = throttleKey(email);
  const rec = loginAttempts.get(k) || { count: 0, until: Date.now() + 10 * 60 * 1000 };
  rec.count += 1;
  rec.until = Date.now() + 10 * 60 * 1000;
  loginAttempts.set(k, rec);
}
function clearFailures(email) {
  loginAttempts.delete(throttleKey(email));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOMAIN_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

function normalizeDomain(raw) {
  let d = String(raw || '').trim().toLowerCase();
  d = d.replace(/^https?:\/\//, '').replace(/^www\./, '');
  d = d.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  return d;
}

function newToken() {
  return 'trendads-' + crypto.randomBytes(18).toString('hex');
}

function toPaistres(v) {
  const n = Number(String(v).replace(/,/g, ''));
  if (!isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100);
}

async function lastDays(userId, days, siteId) {
  const out = [];
  const map = new Map();
  const params = [userId, days];
  let sql = `SELECT e.day::text AS day, COALESCE(SUM(e.revenue_piastres),0)::bigint AS revenue_piastres
             FROM earnings_daily e JOIN sites s ON s.id = e.site_id
             WHERE s.user_id = $1 AND e.day >= (CURRENT_DATE - ($2::int - 1))`;
  if (siteId) {
    params.push(siteId);
    sql += ` AND s.id = $3`;
  }
  sql += ` GROUP BY e.day`;
  const r = await q(sql, params);
  r.rows.forEach((row) => map.set(row.day, Number(row.revenue_piastres)));
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(12, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push({ day: key, revenue_piastres: map.get(key) || 0 });
  }
  return out;
}

async function userTotals(userId) {
  const r = await q(
    `SELECT
       COALESCE(SUM(e.revenue_piastres),0)::bigint AS total,
       COALESCE(SUM(CASE WHEN e.day >= date_trunc('month', CURRENT_DATE) THEN e.revenue_piastres ELSE 0 END),0)::bigint AS month,
       COALESCE(SUM(CASE WHEN e.day = CURRENT_DATE THEN e.revenue_piastres ELSE 0 END),0)::bigint AS today,
       COALESCE(SUM(CASE WHEN e.day >= CURRENT_DATE - 29 THEN e.impressions ELSE 0 END),0)::bigint AS impressions30,
       COALESCE(SUM(CASE WHEN e.day >= CURRENT_DATE - 29 THEN e.clicks ELSE 0 END),0)::bigint AS clicks30
     FROM earnings_daily e JOIN sites s ON s.id = e.site_id
     WHERE s.user_id = $1`,
    [userId]
  );
  const t = r.rows[0];
  const w = await q(
    `SELECT COALESCE(SUM(amount_piastres),0)::bigint AS taken FROM withdrawals
     WHERE user_id = $1 AND status IN ('pending','approved','paid')`,
    [userId]
  );
  const total = Number(t.total);
  const taken = Number(w.rows[0].taken);
  const impressions30 = Number(t.impressions30);
  const clicks30 = Number(t.clicks30);
  return {
    totalRevenue: total,
    monthRevenue: Number(t.month),
    todayRevenue: Number(t.today),
    impressions30,
    clicks30,
    ctr30: impressions30 ? (clicks30 / impressions30) * 100 : 0,
    withdrawn: taken,
    balance: Math.max(0, total - taken),
  };
}

async function userSites(userId) {
  const r = await q(
    `SELECT s.id, s.domain, s.status, s.verify_token, s.created_at, s.verified_at,
            COALESCE(SUM(e.impressions),0)::bigint AS impressions,
            COALESCE(SUM(e.clicks),0)::bigint AS clicks,
            COALESCE(SUM(e.revenue_piastres),0)::bigint AS revenue_piastres
     FROM sites s LEFT JOIN earnings_daily e ON e.site_id = s.id
     WHERE s.user_id = $1
     GROUP BY s.id
     ORDER BY s.created_at DESC`,
    [userId]
  );
  return r.rows;
}

/* ---------- public ---------- */

app.get('/', (req, res) => {
  if (req.user && req.user.role !== 'publisher') return res.redirect(homeFor(req.user));
  res.send(V.homePage(null));
});

app.get('/healthz', (req, res) => res.type('text').send('ok'));

app.get('/register', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.send(V.registerStartPage({ user: null }));
});

app.get('/register/new', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.send(V.registerWizardPage({ user: null, startStep: 0 }));
});

app.get('/welcome', requireUser, (req, res) => {
  res.send(V.welcomePage({ user: req.user, profile: req.user }));
});

app.post(
  '/register',
  ah(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const password2 = String(req.body.password2 || '');
    const content_type = String(req.body.content_type || '').trim().slice(0, 80);
    const site_name = String(req.body.site_name || '').trim().slice(0, 120);
    const monthly_visits = String(req.body.monthly_visits || '').trim().slice(0, 80);
    const country = String(req.body.country || 'مصر').trim().slice(0, 60);
    const payout_method = String(req.body.payout_method || '').trim().slice(0, 40);
    const goalRaw = Number(req.body.goal_piastres || 0);
    const goal_piastres = isFinite(goalRaw) && goalRaw > 0 ? Math.round(goalRaw) : null;
    const values = { name, email, phone, content_type, site_name, monthly_visits, country, goal_piastres, payout_method };
    const fail = (msg, step) =>
      res.status(400).send(V.registerWizardPage({ user: null, error: msg, values, startStep: typeof step === 'number' ? step : 4 }));

    if (name.length < 2) return fail('اكتب اسمك بالكامل.', 2);
    if (!EMAIL_RE.test(email)) return fail('الإيميل مش صحيح.', 2);
    if (password.length < 8) return fail('الباسورد لازم 8 حروف أو أرقام على الأقل.', 2);
    if (password !== password2) return fail('الباسورد مش متطابق.', 2);
    if (!req.body.terms) return fail('لازم توافق على شروط الاستخدام.', 4);

    const exists = await q('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rowCount) return fail('الإيميل ده مسجل بالفعل. جرّب تسجيل الدخول.', 2);

    const hash = await bcrypt.hash(password, 10);
    const r = await q(
      `INSERT INTO users (name, email, phone, password_hash, role, content_type, site_name, monthly_visits, country, goal_piastres, payout_method)
       VALUES ($1,$2,$3,$4,'publisher',$5,$6,$7,$8,$9,$10) RETURNING id`,
      [name, email, phone || null, hash, content_type || null, site_name || null, monthly_visits || null, country || null, goal_piastres, payout_method || null]
    );
    req.session.uid = r.rows[0].id;
    res.redirect('/welcome');
  })
);

app.get('/login', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.send(V.authPage({ mode: 'login' }));
});

app.post(
  '/login',
  ah(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const fail = () => res.status(400).send(V.authPage({ mode: 'login', error: 'الإيميل أو الباسورد مش صح.', values: { email } }));

    if (isThrottled(email)) {
      return res.status(429).send(V.authPage({ mode: 'login', error: 'محاولات دخول كتير. استنى 10 دقايق وجرب تاني.', values: { email } }));
    }
    const r = await q('SELECT id, password_hash, role, status FROM users WHERE email = $1', [email]);
    if (!r.rowCount) {
      noteFailure(email);
      return fail();
    }
    const u = r.rows[0];
    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) {
      noteFailure(email);
      return fail();
    }
    if (u.status !== 'active') {
      return res.status(403).send(V.authPage({ mode: 'login', error: 'الحساب موقوف. كلم الدعم.', values: { email } }));
    }
    clearFailures(email);
    req.session.uid = u.id;
    res.redirect(homeFor(u));
  })
);

app.post('/logout', (req, res) => {
  req.session = null;
  res.redirect('/');
});

/* ---------- publisher dashboard ---------- */

app.get(
  '/dashboard',
  requireUser,
  ah(async (req, res) => {
    const [stats, sites, days] = await Promise.all([
      userTotals(req.user.id),
      userSites(req.user.id),
      lastDays(req.user.id, 14),
    ]);
    res.send(
      V.dashboardPage({
        user: req.user,
        stats,
        sites,
        days,
        flashOk: req.query.signedup ? 'تم إنشاء حسابك. ضيف موقعك الأول عشان تبدأ.' : null,
      })
    );
  })
);

app.get(
  '/dashboard/sites',
  requireUser,
  ah(async (req, res) => {
    const sites = await userSites(req.user.id);
    res.send(V.sitesPage({ user: req.user, sites, error: req.query.error, ok: req.query.ok }));
  })
);

app.post(
  '/dashboard/sites',
  requireUser,
  ah(async (req, res) => {
    const domain = normalizeDomain(req.body.domain);
    if (!DOMAIN_RE.test(domain)) {
      return res.redirect('/dashboard/sites?error=' + encodeURIComponent('الدومين مش صحيح. اكتبه كده: example.com'));
    }
    const mine = await q('SELECT 1 FROM sites WHERE user_id = $1 AND domain = $2', [req.user.id, domain]);
    if (mine.rowCount) {
      return res.redirect('/dashboard/sites?error=' + encodeURIComponent('الموقع ده مضاف عندك بالفعل.'));
    }
    const other = await q("SELECT 1 FROM sites WHERE domain = $1 AND status = 'verified'", [domain]);
    if (other.rowCount) {
      return res.redirect('/dashboard/sites?error=' + encodeURIComponent('الموقع ده متأكد على حساب تاني. لو الموقع بتاعك كلم الدعم.'));
    }
    const r = await q('INSERT INTO sites (user_id, domain, verify_token) VALUES ($1,$2,$3) RETURNING id', [
      req.user.id,
      domain,
      newToken(),
    ]);
    res.redirect('/dashboard/sites/' + r.rows[0].id);
  })
);

async function loadSite(req, res) {
  const r = await q(
    `SELECT s.*, COALESCE(SUM(e.impressions),0)::bigint AS impressions,
            COALESCE(SUM(e.clicks),0)::bigint AS clicks,
            COALESCE(SUM(e.revenue_piastres),0)::bigint AS revenue_piastres
     FROM sites s LEFT JOIN earnings_daily e ON e.site_id = s.id
     WHERE s.id = $1 GROUP BY s.id`,
    [req.params.id]
  );
  if (!r.rowCount) return null;
  const site = r.rows[0];
  if (site.user_id !== req.user.id) return null;
  return site;
}

app.get(
  '/dashboard/sites/:id',
  requireUser,
  ah(async (req, res) => {
    const site = await loadSite(req, res);
    if (!site) return res.status(404).send(V.errorPage({ user: req.user, code: 404, message: 'الموقع مش موجود.' }));
    res.send(V.sitePage({ user: req.user, site, error: req.query.error, ok: req.query.ok }));
  })
);

app.get(
  '/dashboard/sites/:id/verify.txt',
  requireUser,
  ah(async (req, res) => {
    const site = await loadSite(req, res);
    if (!site) return res.status(404).send('not found');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="trendads-verify.txt"`);
    res.send(site.verify_token);
  })
);

async function checkOwnership(domain, token) {
  const headers = { 'user-agent': 'TrendAds-Verifier/1.0 (+https://trendads.onrender.com)' };
  const fileUrls = [`https://${domain}/trendads-verify.txt`, `http://${domain}/trendads-verify.txt`];
  for (const url of fileUrls) {
    try {
      const r = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(12000) });
      if (r.ok) {
        const text = (await r.text()).slice(0, 4000);
        if (text.includes(token)) return true;
      }
    } catch (e) {
      /* try next */
    }
  }
  const pageUrls = [`https://${domain}/`, `http://${domain}/`];
  for (const url of pageUrls) {
    try {
      const r = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(12000) });
      if (r.ok) {
        const html = (await r.text()).slice(0, 400000);
        if (html.includes(token)) return true;
      }
    } catch (e) {
      /* try next */
    }
  }
  return false;
}

app.post(
  '/dashboard/sites/:id/verify',
  requireUser,
  ah(async (req, res) => {
    const site = await loadSite(req, res);
    if (!site) return res.status(404).send(V.errorPage({ user: req.user, code: 404, message: 'الموقع مش موجود.' }));
    if (site.status === 'verified') return res.redirect('/dashboard/sites/' + site.id);
    const ok = await checkOwnership(site.domain, site.verify_token);
    if (!ok) {
      return res.redirect(
        '/dashboard/sites/' +
          site.id +
          '?error=' +
          encodeURIComponent('مالقيناش كود التحقق على الموقع. تأكد إن الملف أو الميتا تاج مرفوع صح، وجرب تاني بعد شوية.')
      );
    }
    await q("UPDATE sites SET status = 'verified', verified_at = now() WHERE id = $1", [site.id]);
    res.redirect('/dashboard/sites/' + site.id + '?ok=' + encodeURIComponent('تم تأكيد ملكية الموقع. مبروك!'));
  })
);

app.get(
  '/dashboard/earnings',
  requireUser,
  ah(async (req, res) => {
    const siteFilter = req.query.site ? Number(req.query.site) : null;
    const sites = await userSites(req.user.id);
    const params = [req.user.id];
    let sql = `SELECT e.day::text AS day, s.domain, e.impressions, e.clicks, e.revenue_piastres
               FROM earnings_daily e JOIN sites s ON s.id = e.site_id
               WHERE s.user_id = $1 AND e.day >= CURRENT_DATE - 59`;
    if (siteFilter) {
      params.push(siteFilter);
      sql += ` AND s.id = $2`;
    }
    sql += ' ORDER BY e.day DESC, s.domain ASC LIMIT 400';
    const rows = (await q(sql, params)).rows;
    const totals = await userTotals(req.user.id);
    totals.siteFilter = siteFilter;
    const days = await lastDays(req.user.id, 14, siteFilter);
    res.send(V.earningsPage({ user: req.user, sites, rows, totals, days }));
  })
);

app.get(
  '/dashboard/withdraw',
  requireUser,
  ah(async (req, res) => {
    const totals = await userTotals(req.user.id);
    const history = (
      await q('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50', [req.user.id])
    ).rows;
    res.send(
      V.withdrawPage({
        user: req.user,
        balance: totals.balance,
        history,
        error: req.query.error,
        ok: req.query.ok,
      })
    );
  })
);

app.post(
  '/dashboard/withdraw',
  requireUser,
  ah(async (req, res) => {
    const amount = toPaistres(req.body.amount);
    const method = String(req.body.method || '');
    const account = String(req.body.account || '').trim();
    const totals = await userTotals(req.user.id);
    const err = (m) => res.redirect('/dashboard/withdraw?error=' + encodeURIComponent(m));

    if (!['vodafone_cash', 'instapay', 'bank'].includes(method)) return err('اختار طريقة الاستلام.');
    if (account.length < 6) return err('اكتب رقم المحفظة أو الحساب صح.');
    if (amount < V.MIN_WITHDRAW_PIASTRES) return err('الحد الأدنى للسحب ' + V.egp(V.MIN_WITHDRAW_PIASTRES) + '.');
    if (amount > totals.balance) return err('المبلغ أكبر من رصيدك المتاح.');
    const pending = await q("SELECT 1 FROM withdrawals WHERE user_id = $1 AND status = 'pending'", [req.user.id]);
    if (pending.rowCount) return err('عندك طلب سحب معلق بالفعل. استنى لما يتراجع.');

    await q('INSERT INTO withdrawals (user_id, amount_piastres, method, account) VALUES ($1,$2,$3,$4)', [
      req.user.id,
      amount,
      method,
      account,
    ]);
    res.redirect('/dashboard/withdraw?ok=' + encodeURIComponent('تم تسجيل طلب السحب. بنراجعه يدويًا وهنبلغك على إيميل حسابك.'));
  })
);


/* ---------- advertiser side ---------- */

function requireLogin(req, res, next) {
  if (!req.user) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  next();
}

app.get('/advertise', (req, res) => res.send(A.adStartPage({ user: req.user })));

app.get('/advertise/register', (req, res) => {
  if (req.user) return res.redirect('/advertise/new');
  res.send(A.advertiserRegisterPage({}));
});

app.post(
  '/advertise/register',
  ah(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const password2 = String(req.body.password2 || '');
    const fail = (m) => res.status(400).send(A.advertiserRegisterPage({ error: m, values: { name, email } }));
    if (name.length < 2) return fail('اكتب اسمك بالكامل.');
    if (!EMAIL_RE.test(email)) return fail('الإيميل مش صحيح.');
    if (password.length < 8) return fail('الباسورد لازم 8 حروف أو أرقام على الأقل.');
    if (password !== password2) return fail('الباسورد مش متطابق.');
    const exists = await q('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rowCount) return fail('الإيميل ده مسجل بالفعل. جرّب تسجيل الدخول.');
    const hash = await bcrypt.hash(password, 10);
    const r = await q(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'advertiser') RETURNING id",
      [name, email, hash]
    );
    req.session.uid = r.rows[0].id;
    res.redirect('/advertise/new');
  })
);

app.get('/advertise/new', requireLogin, (req, res) => {
  res.send(A.campaignWizardPage({ user: req.user, startStep: 0 }));
});

app.post(
  '/advertise/new',
  requireLogin,
  ah(async (req, res) => {
    const b = req.body;
    const goal = String(b.goal || '');
    const campaign_name = String(b.campaign_name || '').trim().slice(0, 120);
    const daily_budget = Math.round(Number(b.daily_budget || 0) * 100);
    const start_date = String(b.start_date || '').trim();
    const end_date = String(b.end_date || '').trim();
    const max_cpa = b.max_cpa ? Math.round(Number(b.max_cpa) * 100) : null;
    const country = String(b.country || '').trim().slice(0, 60);
    const language = String(b.language || '').trim().slice(0, 40);
    const age_range = String(b.age_range || '').trim().slice(0, 20);
    const interests = [].concat(b.interests || []).map((i) => String(i).slice(0, 40)).join(', ');
    const ad_title = String(b.ad_title || '').trim().slice(0, 60);
    const ad_description = String(b.ad_desc || '').trim().slice(0, 120);
    const ad_url = String(b.ad_url || '').trim().slice(0, 300);
    const values = Object.assign({}, b, { interests: [].concat(b.interests || []) });
    const fail = (m, step) =>
      res.status(400).send(A.campaignWizardPage({ user: req.user, error: m, values, startStep: typeof step === 'number' ? step : 4 }));

    if (!['video_views', 'channel_subs', 'site_visits'].includes(goal)) return fail('اختار هدف الحملة.', 0);
    if (campaign_name.length < 2) return fail('اكتب اسم الحملة.', 1);
    if (!(daily_budget >= 5000)) return fail('أقل ميزانية يومية 50 ج.م.', 1);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start_date)) return fail('اختار تاريخ بداية صحيح.', 1);
    if (end_date && !/^\d{4}-\d{2}-\d{2}$/.test(end_date)) return fail('تاريخ النهاية مش صحيح.', 1);
    if (end_date && end_date < start_date) return fail('تاريخ النهاية لازم يكون بعد البداية.', 1);
    if (!ad_title) return fail('اكتب عنوان الإعلان.', 3);
    if (!ad_description) return fail('اكتب وصف الإعلان.', 3);
    if (!/^https?:\/\/\S+$/.test(ad_url)) return fail('اللينك لازم يبدأ بـ http:// أو https://', 3);
    if (!b.terms) return fail('لازم توافق على إرسال الحملة للمراجعة.', 4);

    await q(
      `INSERT INTO campaigns (user_id, name, goal, daily_budget_piastres, start_date, end_date, max_cpa_piastres,
        country, language, age_range, interests, ad_title, ad_description, ad_url, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending_review')`,
      [req.user.id, campaign_name, goal, daily_budget, start_date, end_date || null, max_cpa,
       country || null, language || null, age_range || null, interests || null, ad_title, ad_description, ad_url]
    );
    res.redirect('/advertise/dashboard?created=1');
  })
);

async function ownCampaign(userId, id) {
  if (!/^[0-9]+$/.test(String(id))) return null;
  const r = await q('SELECT * FROM campaigns WHERE id = $1 AND user_id = $2', [id, userId]);
  return r.rowCount ? r.rows[0] : null;
}

function campaignTotals(rows) {
  return rows.reduce(
    (acc, r) => ({
      impressions: acc.impressions + Number(r.impressions || 0),
      clicks: acc.clicks + Number(r.clicks || 0),
      cost: acc.cost + Number(r.cost_piastres || 0),
    }),
    { impressions: 0, clicks: 0, cost: 0 }
  );
}

function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function csvResponse(res, filename, header, rows) {
  const body = '\ufeff' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(body);
}

app.get(
  '/advertise/campaigns/:id',
  requireLogin,
  ah(async (req, res) => {
    const campaign = await ownCampaign(req.user.id, req.params.id);
    if (!campaign) return res.status(404).send(V.errorPage({ user: req.user, code: 404, message: 'الحملة مش موجودة.' }));
    const rows = (
      await q('SELECT day::text AS day, impressions, clicks, cost_piastres FROM campaign_daily WHERE campaign_id = $1 ORDER BY day DESC LIMIT 90', [
        campaign.id,
      ])
    ).rows;
    const days = [];
    const map = new Map(rows.map((r) => [r.day, Number(r.cost_piastres)]));
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setUTCHours(12, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ day: key, cost_piastres: map.get(key) || 0 });
    }
    res.send(A.campaignDetailPage({ user: req.user, campaign, rows, totals: campaignTotals(rows), days }));
  })
);

app.get(
  '/advertise/campaigns/:id/export.csv',
  requireLogin,
  ah(async (req, res) => {
    const campaign = await ownCampaign(req.user.id, req.params.id);
    if (!campaign) return res.status(404).send('not found');
    const rows = (
      await q('SELECT day::text AS day, impressions, clicks, cost_piastres FROM campaign_daily WHERE campaign_id = $1 ORDER BY day ASC', [
        campaign.id,
      ])
    ).rows;
    const out = rows.map((r) => {
      const cpc = r.clicks ? Math.round(Number(r.cost_piastres) / Number(r.clicks)) / 100 : '';
      const ctr = r.impressions ? ((Number(r.clicks) / Number(r.impressions)) * 100).toFixed(2) : '0.00';
      return [r.day, r.impressions, r.clicks, (Number(r.cost_piastres) / 100).toFixed(2), cpc === '' ? '' : cpc.toFixed(2), ctr];
    });
    csvResponse(res, 'trendads-campaign-' + campaign.id + '.csv', ['التاريخ', 'الظهور', 'النقرات', 'التكلفة (ج.م)', 'CPC (ج.م)', 'نسبة النقر %'], out);
  })
);

app.get(
  '/advertise/export.csv',
  requireLogin,
  ah(async (req, res) => {
    const rows = (
      await q(
        `SELECT c.name, c.goal, c.status, d.day::text AS day, d.impressions, d.clicks, d.cost_piastres
         FROM campaigns c JOIN campaign_daily d ON d.campaign_id = c.id
         WHERE c.user_id = $1 ORDER BY c.id ASC, d.day ASC`,
        [req.user.id]
      )
    ).rows;
    const out = rows.map((r) => {
      const cpc = r.clicks ? (Number(r.cost_piastres) / Number(r.clicks) / 100).toFixed(2) : '';
      return [r.name, A.goalLabel(r.goal), r.status, r.day, r.impressions, r.clicks, (Number(r.cost_piastres) / 100).toFixed(2), cpc];
    });
    csvResponse(res, 'trendads-campaigns.csv', ['الحملة', 'الهدف', 'الحالة', 'التاريخ', 'الظهور', 'النقرات', 'التكلفة (ج.م)', 'CPC (ج.م)'], out);
  })
);

app.get(
  '/advertise/dashboard',
  requireLogin,
  ah(async (req, res) => {
    const campaigns = (
      await q(
        `SELECT c.*,
                COALESCE(SUM(d.impressions),0)::bigint AS impressions,
                COALESCE(SUM(d.clicks),0)::bigint AS clicks,
                COALESCE(SUM(d.cost_piastres),0)::bigint AS cost_piastres
         FROM campaigns c LEFT JOIN campaign_daily d ON d.campaign_id = c.id
         WHERE c.user_id = $1
         GROUP BY c.id ORDER BY c.created_at DESC LIMIT 100`,
        [req.user.id]
      )
    ).rows;
    const totals = campaigns.reduce(
      (acc, c) => ({
        impressions: acc.impressions + Number(c.impressions),
        clicks: acc.clicks + Number(c.clicks),
        cost: acc.cost + Number(c.cost_piastres),
      }),
      { impressions: 0, clicks: 0, cost: 0 }
    );
    const daily = (
      await q(
        `SELECT d.day::text AS day, COALESCE(SUM(d.cost_piastres),0)::bigint AS cost
         FROM campaign_daily d JOIN campaigns c ON c.id = d.campaign_id
         WHERE c.user_id = $1 AND d.day >= CURRENT_DATE - 13 GROUP BY d.day`,
        [req.user.id]
      )
    ).rows;
    const dayMap = new Map(daily.map((r) => [r.day, Number(r.cost)]));
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setUTCHours(12, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ day: key, cost_piastres: dayMap.get(key) || 0 });
    }
    res.send(A.advertiserDashboardPage({ user: req.user, campaigns, totals, days }));
  })
);

/* ---------- admin ---------- */

app.get('/admin/login', (req, res) => {
  if (req.user && req.user.role === 'admin') return res.redirect('/admin');
  res.send(V.authPage({ mode: 'login', adminMode: true, error: req.query.error }));
});

app.get(
  '/admin',
  requireAdmin,
  ah(async (req, res) => {
    const stats = (
      await q(`SELECT
        (SELECT count(*) FROM users WHERE role = 'publisher') AS publishers,
        (SELECT count(*) FROM sites) AS sites,
        (SELECT count(*) FROM withdrawals WHERE status = 'pending') AS pending,
        (SELECT COALESCE(SUM(revenue_piastres),0) FROM earnings_daily) AS revenue`)
    ).rows[0];

    const publishers = (
      await q(`SELECT u.id, u.name, u.email, u.phone, u.status,
                      count(DISTINCT s.id) AS site_count,
                      COALESCE(SUM(e.revenue_piastres),0)::bigint AS revenue_piastres
               FROM users u
               LEFT JOIN sites s ON s.user_id = u.id
               LEFT JOIN earnings_daily e ON e.site_id = s.id
               WHERE u.role = 'publisher'
               GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`)
    ).rows;

    const sites = (
      await q(`SELECT s.id, s.domain, s.status, u.name,
                      COALESCE(SUM(e.revenue_piastres),0)::bigint AS revenue_piastres
               FROM sites s JOIN users u ON u.id = s.user_id
               LEFT JOIN earnings_daily e ON e.site_id = s.id
               GROUP BY s.id, u.name ORDER BY s.created_at DESC LIMIT 200`)
    ).rows;

    const withdrawals = (
      await q(`SELECT w.*, u.name, u.email FROM withdrawals w JOIN users u ON u.id = w.user_id
               ORDER BY CASE WHEN w.status = 'pending' THEN 0 ELSE 1 END, w.created_at DESC LIMIT 200`)
    ).rows;

    const campaigns = (
      await q(`SELECT c.*, u.name AS owner_name, u.email AS owner_email
               FROM campaigns c JOIN users u ON u.id = c.user_id
               ORDER BY CASE WHEN c.status = 'pending_review' THEN 0 ELSE 1 END, c.created_at DESC LIMIT 200`)
    ).rows;

    res.send(
      V.adminPage({
        campaignsHtml: A.campaignsPanel(campaigns),
        user: req.user,
        stats: {
          publishers: Number(stats.publishers),
          sites: Number(stats.sites),
          pendingWithdrawals: Number(stats.pending),
          revenue: Number(stats.revenue),
        },
        publishers,
        sites,
        withdrawals,
      })
    );
  })
);

app.post(
  '/admin/withdrawals/:id/:action',
  requireAdmin,
  ah(async (req, res) => {
    const map = { approve: 'approved', reject: 'rejected', paid: 'paid' };
    const status = map[req.params.action];
    if (!status) return res.status(400).send('bad action');
    await q('UPDATE withdrawals SET status = $1, decided_at = now() WHERE id = $2', [status, req.params.id]);
    res.redirect('/admin');
  })
);

app.post(
  '/admin/users/:id/toggle',
  requireAdmin,
  ah(async (req, res) => {
    await q(
      "UPDATE users SET status = CASE WHEN status = 'active' THEN 'suspended' ELSE 'active' END WHERE id = $1 AND role = 'publisher'",
      [req.params.id]
    );
    res.redirect('/admin');
  })
);

app.post(
  '/admin/campaigns/:id/:action',
  requireAdmin,
  ah(async (req, res) => {
    const map = { approve: 'active', pause: 'paused', reject: 'rejected' };
    const status = map[req.params.action];
    if (!status) return res.status(400).send('bad action');
    await q('UPDATE campaigns SET status = $1 WHERE id = $2', [status, req.params.id]);
    res.redirect('/admin');
  })
);

app.post(
  '/admin/sites/:id/:action',
  requireAdmin,
  ah(async (req, res) => {
    if (req.params.action === 'verify') {
      await q("UPDATE sites SET status = 'verified', verified_at = now() WHERE id = $1", [req.params.id]);
    } else if (req.params.action === 'reject') {
      await q("UPDATE sites SET status = 'rejected' WHERE id = $1", [req.params.id]);
    } else {
      return res.status(400).send('bad action');
    }
    res.redirect('/admin');
  })
);

/* ---------- errors ---------- */

app.use((req, res) => {
  res.status(404).send(V.errorPage({ user: req.user, code: 404, message: 'الصفحة اللي بتدور عليها مش موجودة.' }));
});

app.use((err, req, res, next) => {
  console.error('[error]', err && err.stack ? err.stack : err);
  res.status(500).send(V.errorPage({ user: req.user, code: 500, message: 'حصل خطأ عندنا. جرب تاني بعد شوية.' }));
});

(async () => {
  try {
    await initDb();
    await seedAdmin();
  } catch (e) {
    console.error('[startup] database init failed:', e.message);
  }
  app.listen(PORT, () => console.log('TrendAds listening on ' + PORT));
})();
