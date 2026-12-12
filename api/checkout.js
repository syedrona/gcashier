'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method tidak diizinkan' });

    const user = await auth.requireFeature(req, res, 'kasir');
    if (!user) return;

    const body = await readBody(req);
    const cash = Math.floor(Number(body.cash) || 0);
    const discount = Math.max(0, Math.floor(Number(body.discount) || 0));
    const buyer = String(body.buyer || '').trim().slice(0, 120);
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
      p_buyer: buyer,
      p_discount: discount,
    });

    const products = await sb.getProducts();
    return sendJson(res, 201, { transaction, products });
  } catch (err) {
    return handleError(res, err);
  }
};
