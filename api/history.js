'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    // Riwayat transaksi strictly khusus Admin
    const admin = await auth.requireAdmin(req, res);
    if (!admin) return;

    if (req.method === 'GET') {
      const [history, users] = await Promise.all([sb.getHistory(500), sb.getPublicUsers()]);
      const cashiers = [...new Set([
        ...users.map((u) => u.name),
        ...history.map((tx) => tx.cashier).filter(Boolean),
      ])];
      return sendJson(res, 200, { history, cashiers });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      if (body.action !== 'void') return sendJson(res, 400, { error: 'Aksi tidak dikenal' });
      const no = String(body.no || '').trim();
      if (!no) return sendJson(res, 400, { error: 'Nomor struk wajib diisi' });

      const transaction = await sb.rpc('rpc_void_transaction', {
        p_no: no,
        p_voided_by: admin.name,
      });
      const [history, products] = await Promise.all([sb.getHistory(500), sb.getProducts()]);
      return sendJson(res, 200, { transaction, history, products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
