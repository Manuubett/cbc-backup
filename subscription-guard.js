'use strict';

// guard.js — closes the routes of the payment/SMS server that anyone on the
// internet can call today:
//   - POST /api/sms/owner-broadcast  (sends SMS to any number from YOUR account)
//   - POST /api/sms/send-school, /api/sms/send-bulk-school, /api/wallet/topup,
//     GET  /api/wallet/balance/:schoolId  (only a school id was needed)
//   - POST /api/ai-remark, /api/sms/send, /api/referrals/notify-signup
//   - GET  /api/schools/pending, /api/schools/:id, /api/test
//
// SAFE ROLLOUT: by default the guard only REPORTS. It logs
//   [guard] WOULD BLOCK ...
// for every request that would be refused, and lets it through. Watch the log
// for a few days, fix any page that still calls without signing in, then set
// GUARD_ENFORCE=true on Render to start refusing.
//
// INSTALL (server.js): right after  app.use(express.json());  add
//   require('./guard').install(app, { db, admin });
// It must come BEFORE the line that installs billing and before any route.

const crypto = require('crypto');

exports.install = function install(app, { admin, db }) {
  if (!db) {
    console.warn('[guard] Firestore not configured — guard not installed');
    return;
  }

  const ENFORCE   = process.env.GUARD_ENFORCE === 'true';
  const OWNER_UID = process.env.OWNER_UID || 'TX0AUlVnW1cUr2x8Hgw3dYE45Xe2'; // same default as billing.js

  const bearer = req => {
    const m = /^Bearer (.+)$/i.exec(req.headers.authorization || '');
    return m ? m[1] : null;
  };

  const safeEqual = (a, b) => {
    const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
    return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
  };

  async function decode(req) {
    const t = bearer(req);
    if (!t) return null;
    try { return await admin.auth().verifyIdToken(t); } catch (_) { return null; }
  }

  // users/{uid} lookups are cached for a minute to keep Firestore reads low
  const cache = new Map();
  async function userDoc(uid) {
    const hit = cache.get(uid);
    if (hit && Date.now() - hit.at < 60_000) return hit.data;
    const snap = await db.collection('users').doc(uid).get();
    const data = snap.exists ? snap.data() : null;
    cache.set(uid, { at: Date.now(), data });
    return data;
  }

  // the school a signed-in admin/teacher belongs to, or null
  async function schoolOf(decoded) {
    const u = await userDoc(decoded.uid);
    if (!u || u.disabled === true) return null;
    if (u.status && u.status !== 'active') return null;
    if (u.role === 'admin') return decoded.uid;
    if (u.role === 'teacher' && u.schoolId) return u.schoolId;
    return null;
  }

  async function isOwner(req, decoded) {
    const key = process.env.ADMIN_API_KEY;
    const given = (req.body && req.body.adminKey) || req.headers['x-admin-key'];
    if (key && safeEqual(given, key)) return true;
    return !!decoded && decoded.uid === OWNER_UID;
  }

  // per-user hourly limit for the AI route
  const aiHits = new Map();
  function aiAllowed(uid) {
    const now = Date.now();
    const recent = (aiHits.get(uid) || []).filter(t => now - t < 3_600_000);
    if (recent.length >= 80) { aiHits.set(uid, recent); return false; }
    recent.push(now); aiHits.set(uid, recent);
    return true;
  }

  // method, path pattern, what is required
  const RULES = [
    ['POST', /^\/api\/sms\/send-school$/,            { kind: 'school', body: 'schoolId' }],
    ['POST', /^\/api\/sms\/send-bulk-school$/,       { kind: 'school', body: 'schoolId' }],
    ['POST', /^\/api\/wallet\/topup$/,               { kind: 'school', body: 'schoolId' }],
    ['GET',  /^\/api\/wallet\/balance\/([^/]+)$/,    { kind: 'school', param: 1 }],
    ['POST', /^\/api\/ai-remark$/,                   { kind: 'user', ai: true }],
    ['POST', /^\/api\/sms\/send$/,                   { kind: 'user' }],
    ['POST', /^\/api\/referrals\/notify-signup$/,    { kind: 'user' }],
    ['POST', /^\/api\/sms\/owner-broadcast$/,        { kind: 'owner' }],
    ['GET',  /^\/api\/sms\/owner-broadcast\/[^/]+$/, { kind: 'owner' }],
    ['GET',  /^\/api\/schools\/pending$/,            { kind: 'owner' }],
    ['GET',  /^\/api\/test$/,                        { kind: 'owner' }],
    ['GET',  /^\/api\/schools\/([^/]+)$/,            { kind: 'ownerOrSelf', param: 1 }],
  ];

  app.use(async (req, res, next) => {
    const rule = RULES.find(([m, re]) => m === req.method && re.test(req.path));
    if (!rule) return next();

    const [, re, cfg] = rule;
    let verdict = null; // null = allowed, otherwise [status, code]

    try {
      const decoded = await decode(req);
      const target = cfg.param ? decodeURIComponent(re.exec(req.path)[cfg.param]) : (cfg.body ? (req.body || {})[cfg.body] : null);

      if (cfg.kind === 'owner') {
        if (!(await isOwner(req, decoded))) verdict = [decoded ? 403 : 401, decoded ? 'FORBIDDEN' : 'AUTH_REQUIRED'];

      } else if (cfg.kind === 'ownerOrSelf') {
        const ok = (await isOwner(req, decoded)) || (decoded && decoded.uid === target);
        if (!ok) verdict = [decoded ? 403 : 401, decoded ? 'FORBIDDEN' : 'AUTH_REQUIRED'];

      } else if (cfg.kind === 'user') {
        if (!decoded) verdict = [401, 'AUTH_REQUIRED'];
        else if (cfg.ai && !aiAllowed(decoded.uid)) verdict = [429, 'RATE_LIMITED'];

      } else if (cfg.kind === 'school') {
        if (!decoded) verdict = [401, 'AUTH_REQUIRED'];
        else if (!(await isOwner(req, decoded))) {
          const school = await schoolOf(decoded);
          if (!school || !target || school !== target) verdict = [403, 'FORBIDDEN'];
        }
      }
    } catch (err) {
      console.error('[guard] check failed:', err.message);
      verdict = ENFORCE ? [500, 'GUARD_ERROR'] : null;
    }

    if (!verdict) return next();

    console.warn(`[guard] ${ENFORCE ? 'BLOCKED' : 'WOULD BLOCK'} ${req.method} ${req.path} -> ${verdict[0]} ${verdict[1]}`);
    if (!ENFORCE) return next();
    return res.status(verdict[0]).json({ error: verdict[1] });
  });

  console.log(`🛡️  guard installed (${ENFORCE ? 'ENFORCING' : 'report-only'})`);
};
