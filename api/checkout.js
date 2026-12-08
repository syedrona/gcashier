'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method tidak diizinkan' });

    const user = await auth.requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'kasir') {
      return sendJson(res, 403, { error: 'Transaksi penjualan hanya dapat dilakukan oleh akun Kasir.' });
    }

    const body = await readBody(req);
    const cash = Math.floor(Number(body.cash) || 0);
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((i) => ({
        id: String(i.id || '').trim(),
        unitId: i.unitId ? String(i.unitId).trim() : null,
        qty: sb.parseStockInput(i.qty),
      }))
      .filter((i) => i.id && Number.isFinite(i.qty) && i.qty > 0);

    if (!items.length) return sendJson(res, 400, { error: 'Keranjang masih kosong' });

    const transaction = await sb.rpc('rpc_checkout', {
      p_cashier: user.name,
      p_cashier_username: user.username,
      p_cash: cash,
      p_items: items,
    });

    const products = await sb.getProducts();
    return sendJson(res, 201, { transaction, products });
  } catch (err) {
    return handleError(res, err);
  }
};
