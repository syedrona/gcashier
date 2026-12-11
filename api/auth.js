'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { normalizeUser, hasAnyFeature } = require('../lib/features');
const { DEFAULT_SETTINGS } = require('../lib/defaults');
const { sendJson, readBody, getClientMeta, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      let settings = { ...DEFAULT_SETTINGS };
      try {
        settings = await sb.getSettings();
      } catch (err) {
        if (err && (err.code === '42P01' || err.code === 'PGRST205' || err.code === 'MISSING_ENV')) {
          return sendJson(res, 200, {
            user: null,
            settings,
            setupWarning: err.code === 'MISSING_ENV'
              ? err.message
              : 'Database Supabase belum diinisialisasi. Jalankan supabase/schema.sql di SQL Editor Supabase.',
          });
        }
        throw err;
      }

      const user = await auth.getSessionUser(req);
      if (!user) return sendJson(res, 200, { user: null, settings });

      const needProducts = hasAnyFeature(user, ['beranda', 'pantauan', 'pembelian', 'kasir', 'riwayat', 'produk']);
      const products = needProducts ? await sb.getProducts() : [];
      return sendJson(res, 200, { user, settings, products });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const meta = getClientMeta(req);

      if (body.action === 'logout') {
        const active = await auth.getSessionUser(req).catch(() => null);
        if (active) {
          await sb.recordLoginLog({
            userId: active.id,
            username: active.username,
            name: active.name,
            role: active.role,
            event: 'logout',
            ...meta,
          });
        }
        auth.clearSessionCookie(req, res);
        return sendJson(res, 200, { ok: true });
      }

      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) {
        return sendJson(res, 400, { error: 'Masukkan nama pengguna dan kata sandi.' });
      }

      const rows = await sb.select('app_users', 'select=id,username,name,role,features,password_hash');
      const match = (rows || []).find((u) => u.username.toLowerCase() === username.toLowerCase());
      const check = match ? auth.verifyPassword(password, match.password_hash) : { ok: false, needsUpgrade: false };

      if (!match || !check.ok) {
        await sb.recordLoginLog({
          userId: match ? match.id : null,
          username: match ? match.username : username,
          name: match ? match.name : '',
          role: match ? match.role : '',
          event: 'login_failed',
          ...meta,
        });
        return sendJson(res, 401, { error: 'Nama pengguna atau kata sandi salah.' });
      }

      if (check.needsUpgrade) {
        await sb.update('app_users', `id=eq.${encodeURIComponent(match.id)}`, {
          password_hash: auth.hashPassword(password),
        });
      }

      const user = normalizeUser(match);
      auth.setSessionCookie(req, res, user.id);

      await sb.recordLoginLog({
        userId: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        event: 'login_success',
        ...meta,
      });

      const needProducts = hasAnyFeature(user, ['beranda', 'pantauan', 'pembelian', 'kasir', 'riwayat', 'produk']);
      const [settings, products] = await Promise.all([
        sb.getSettings(),
        needProducts ? sb.getProducts() : Promise.resolve([]),
      ]);
      return sendJson(res, 200, { user, settings, products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
