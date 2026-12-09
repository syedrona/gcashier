'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, getClientMeta, handleError } = require('../lib/http');

const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const user = await auth.requireAnyFeature(req, res, ['pantauan', 'riwayat']);
      if (!user) return;

      const [history, users] = await Promise.all([sb.getHistory(500), sb.getPublicUsers()]);
      const cashiers = [...new Set([
        ...users.map((u) => u.name),
        ...history.map((tx) => tx.cashier).filter(Boolean),
      ])];
      return sendJson(res, 200, { history, cashiers });
    }

    if (req.method === 'POST') {
      const actor = await auth.requireFeature(req, res, 'riwayat');
      if (!actor) return;

      const body = await readBody(req);
      if (body.action !== 'void') return sendJson(res, 400, { error: 'Aksi tidak dikenal' });
      const no = String(body.no || '').trim();
      if (!no) return sendJson(res, 400, { error: 'Nomor struk wajib diisi' });

      const transaction = await sb.rpc('rpc_void_transaction', {
        p_no: no,
        p_voided_by: actor.name,
      });

      const meta = getClientMeta(req);
      await sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'transaction',
        action: 'tx_void',
        summary: `Membatalkan transaksi ${transaction.no} (${rp(transaction.total)}) & mengembalikan stok`,
        details: {
          no: transaction.no,
          total: transaction.total,
          cashier: transaction.cashier || '',
          itemCount: Array.isArray(transaction.items) ? transaction.items.length : 0,
        },
        ...meta,
      });

      const [history, products] = await Promise.all([sb.getHistory(500), sb.getProducts()]);
      return sendJson(res, 200, { transaction, history, products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
