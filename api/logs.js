'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    // Log login strictly khusus Admin
    const admin = await auth.requireAdmin(req, res);
    if (!admin) return;

    if (req.method === 'GET') {
      const logs = await sb.getLoginLogs(500);
      return sendJson(res, 200, { logs });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
