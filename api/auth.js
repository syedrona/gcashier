'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { DEFAULT_SETTINGS } = require('../lib/defaults');
const { sendJson, readBody, handleError } = require('../lib/http');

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

      const products = await sb.getProducts();
      return sendJson(res, 200, { user, settings, products });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);

      if (body.action === 'logout') {
        auth.clearSessionCookie(req, res);
        return sendJson(res, 200, { ok: true });
      }

      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) {
        return sendJson(res, 400, { error: 'Masukkan nama pengguna dan kata sandi.' });
      }

      const rows = await sb.select('app_users', 'select=id,username,name,role,password_hash');
      const match = (rows || []).find((u) => u.username.toLowerCase() === username.toLowerCase());
      const check = match ? auth.verifyPassword(password, match.password_hash) : { ok: false, needsUpgrade: false };

      if (!match || !check.ok) {
        return sendJson(res, 401, { error: 'Nama pengguna atau kata sandi salah.' });
      }

      // Tingkatkan hash SHA-256 seed awal menjadi salted scrypt secara otomatis
      if (check.needsUpgrade) {
        await sb.update('app_users', `id=eq.${encodeURIComponent(match.id)}`, {
          password_hash: auth.hashPassword(password),
        });
      }

      const user = { id: match.id, username: match.username, name: match.name, role: match.role };
      auth.setSessionCookie(req, res, user.id);

      const [settings, products] = await Promise.all([sb.getSettings(), sb.getProducts()]);
      return sendJson(res, 200, { user, settings, products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
