'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    // Log Aktivitas terpadu (terletak di bagian bawah fitur Pengguna, khusus Admin)
    const actor = await auth.requireFeature(req, res, 'pengguna');
    if (!actor) return;

    if (req.method === 'GET') {
      const logs = await sb.getActivityLogs(500);
      return sendJson(res, 200, { logs });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
