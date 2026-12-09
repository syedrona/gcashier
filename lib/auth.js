'use strict';

const crypto = require('crypto');
const sb = require('./supabase');
const { sendJson } = require('./http');
const { normalizeUser, hasFeature, hasAnyFeature, isLockedAdmin, FEATURE_LABELS } = require('./features');

const COOKIE_NAME = 'gcashier_session';
const SESSION_TTL_SEC = 60 * 60 * 24; // 24 jam

function sha256(str) {
  return crypto.createHash('sha256').update(String(str), 'utf8').digest('hex');
}

function sessionSecret() {
  const custom = (process.env.SESSION_SECRET || '').trim();
  if (custom) return custom;
  const key = (process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!key) {
    const err = new Error('Konfigurasi SUPABASE_SECRET_KEY belum diatur.');
    err.code = 'MISSING_ENV';
    throw err;
  }
  return sha256(`gcashier-session:${key}`);
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function verifyPassword(pw, stored) {
  if (!stored || typeof stored !== 'string') return { ok: false, needsUpgrade: false };
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { ok: false, needsUpgrade: false };
    const [, salt, expected] = parts;
    const actual = crypto.scryptSync(String(pw), salt, 32).toString('hex');
    return { ok: safeEqualHex(actual, expected), needsUpgrade: false };
  }
  // Kompatibel dengan hash SHA-256 seed awal dari schema.sql (ditingkatkan ke scrypt saat login)
  const legacy = sha256(`gcashier:${pw}`);
  const ok = safeEqualHex(legacy, stored);
  return { ok, needsUpgrade: ok };
}

function signToken(uid) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ uid, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.uid || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = (req.headers && req.headers.cookie) || '';
  const out = {};
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function isHttps(req) {
  const proto = req.headers && req.headers['x-forwarded-proto'];
  return Boolean(process.env.VERCEL || proto === 'https');
}

function setSessionCookie(req, res, uid) {
  const token = signToken(uid);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function getSessionUser(req) {
  const cookies = parseCookies(req);
  const parsed = verifyToken(cookies[COOKIE_NAME]);
  if (!parsed) return null;
  const rows = await sb.select(
    'app_users',
    `id=eq.${encodeURIComponent(parsed.uid)}&select=id,username,name,role,features`
  );
  if (!Array.isArray(rows) || !rows.length) return null;
  return normalizeUser(rows[0]);
}

async function requireAuth(req, res) {
  const user = await getSessionUser(req);
  if (!user) {
    clearSessionCookie(req, res);
    sendJson(res, 401, { error: 'Sesi berakhir, silakan masuk kembali.' });
    return null;
  }
  return user;
}

async function requireFeature(req, res, feature) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (!hasFeature(user, feature)) {
    const label = FEATURE_LABELS[feature] || feature;
    sendJson(res, 403, { error: `Akses ditolak. Fitur "${label}" tidak aktif untuk akun Anda.` });
    return null;
  }
  return user;
}

async function requireAnyFeature(req, res, features) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (!hasAnyFeature(user, features)) {
    sendJson(res, 403, { error: 'Akses ditolak. Anda tidak memiliki izin untuk fitur ini.' });
    return null;
  }
  return user;
}

async function requireAdmin(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (!isLockedAdmin(user)) {
    sendJson(res, 403, { error: 'Akses ditolak. Fitur ini khusus untuk Admin.' });
    return null;
  }
  return user;
}

module.exports = {
  hashPassword,
  verifyPassword,
  setSessionCookie,
  clearSessionCookie,
  getSessionUser,
  requireAuth,
  requireFeature,
  requireAnyFeature,
  requireAdmin,
};
