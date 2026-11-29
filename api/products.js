'use strict';

const crypto = require('crypto');
const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { DEFAULT_PRODUCTS } = require('../lib/defaults');
const { sendJson, readBody, getQuery, handleError } = require('../lib/http');

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(2).toString('hex');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const user = await auth.requireAuth(req, res);
      if (!user) return;
      const products = await sb.getProducts();
      return sendJson(res, 200, { products });
    }

    // Semua mutasi produk & stok khusus Admin
    const admin = await auth.requireAdmin(req, res);
    if (!admin) return;

    if (req.method === 'POST') {
      const body = await readBody(req);

      if (body.action === 'reset') {
        await sb.remove('products', 'id=not.is.null');
        await sb.insert('products', DEFAULT_PRODUCTS);
        const products = await sb.getProducts();
        return sendJson(res, 200, { products });
      }

      if (body.action === 'restock') {
        const id = String(body.id || '').trim();
        const add = Math.floor(Number(body.add) || 0);
        if (!id || add <= 0) return sendJson(res, 400, { error: 'Masukkan jumlah stok lebih dari 0' });
        const rows = await sb.select('products', `id=eq.${encodeURIComponent(id)}&select=id,name,stock`);
        if (!rows || !rows.length) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
        const nextStock = Math.max(0, Number(rows[0].stock) + add);
        const updated = await sb.update('products', `id=eq.${encodeURIComponent(id)}`, { stock: nextStock });
        const products = await sb.getProducts();
        return sendJson(res, 200, { product: updated[0], products });
      }

      // Tambah produk baru
      const name = String(body.name || '').trim();
      const unit = String(body.unit || '').trim();
      const category = String(body.category || '').trim() || 'Lainnya';
      const price = Math.floor(Number(body.price) || 0);
      const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
      if (!name || price <= 0) return sendJson(res, 400, { error: 'Lengkapi nama barang dan harga (> 0)' });

      const existing = await sb.getProducts();
      const maxOrder = existing.reduce((m, p) => Math.max(m, Number(p.sort_order) || 0), 0);
      const created = await sb.insert('products', [{
        id: uid('p'),
        name,
        unit,
        category,
        price,
        stock,
        sort_order: maxOrder + 1,
      }]);
      const products = await sb.getProducts();
      return sendJson(res, 201, { product: created[0], products });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      const id = String(body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID produk wajib diisi' });

      const patch = {};
      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) return sendJson(res, 400, { error: 'Nama barang tidak boleh kosong' });
        patch.name = name;
      }
      if (body.unit !== undefined) patch.unit = String(body.unit).trim();
      if (body.category !== undefined) patch.category = String(body.category).trim() || 'Lainnya';
      if (body.price !== undefined) {
        const price = Math.floor(Number(body.price) || 0);
        if (price <= 0) return sendJson(res, 400, { error: 'Harga harus lebih dari 0' });
        patch.price = price;
      }
      if (body.stock !== undefined) {
        const stock = Math.floor(Number(body.stock));
        if (!Number.isFinite(stock) || stock < 0) return sendJson(res, 400, { error: 'Stok tidak valid' });
        patch.stock = stock;
      }
      if (!Object.keys(patch).length) return sendJson(res, 400, { error: 'Tidak ada perubahan data' });

      const updated = await sb.update('products', `id=eq.${encodeURIComponent(id)}`, patch);
      if (!updated || !updated.length) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
      const products = await sb.getProducts();
      return sendJson(res, 200, { product: updated[0], products });
    }

    if (req.method === 'DELETE') {
      const q = getQuery(req);
      const body = await readBody(req);
      const id = String(q.id || body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID produk wajib diisi' });
      await sb.remove('products', `id=eq.${encodeURIComponent(id)}`);
      const products = await sb.getProducts();
      return sendJson(res, 200, { products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
