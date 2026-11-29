'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const settings = await sb.getSettings();
      return sendJson(res, 200, { settings });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const admin = await auth.requireAdmin(req, res);
      if (!admin) return;

      const body = await readBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Nama toko wajib diisi' });

      const row = {
        id: 1,
        name,
        address: String(body.address || '').trim(),
        phone: String(body.phone || '').trim(),
        note: String(body.note || '').trim(),
        updated_at: new Date().toISOString(),
      };
      await sb.insert('store_settings', [row], { upsert: true, onConflict: 'id' });
      const settings = await sb.getSettings();
      return sendJson(res, 200, { settings });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
