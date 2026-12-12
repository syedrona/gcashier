'use strict';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(payload);
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string') {
      if (!req.body.trim()) return {};
      try { return JSON.parse(req.body); }
      catch { throw new HttpError(400, 'Format JSON tidak valid'); }
    }
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new HttpError(413, 'Ukuran data terlalu besar');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); }
  catch { throw new HttpError(400, 'Format JSON tidak valid'); }
}

function getQuery(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const u = new URL(req.url || '/', 'http://localhost');
  return Object.fromEntries(u.searchParams.entries());
}

function getClientMeta(req) {
  const headers = (req && req.headers) || {};
  const xff = String(headers['x-forwarded-for'] || '');
  const ip = (xff.split(',')[0] || headers['x-real-ip'] || (req && req.socket && req.socket.remoteAddress) || '').trim();
  const userAgent = String(headers['user-agent'] || '').slice(0, 200);
  return { ip, userAgent };
}

function handleError(res, err) {
  if (err instanceof HttpError) {
    return sendJson(res, err.status, { error: err.message });
  }
  const code = err && err.code;
  const msg = String((err && err.message) || '');

  if (code === 'MISSING_ENV') {
    return sendJson(res, 503, { error: msg });
  }
  if (code === '42P01' || code === 'PGRST205' || code === 'PGRST202' || code === '42883') {
    return sendJson(res, 503, {
      error: 'Database Supabase belum siap. Jalankan file supabase/schema.sql di SQL Editor Supabase terlebih dahulu.',
    });
  }
  if (msg.startsWith('INSUFFICIENT_STOCK:')) {
    const [, name, stock] = msg.split(':');
    return sendJson(res, 409, { error: `Stok ${name} tidak mencukupi (tersisa ${stock} satuan dasar)` });
  }
  if (msg.startsWith('PRICE_NOT_SET:')) {
    const [, name] = msg.split(':');
    return sendJson(res, 400, { error: `Harga ${name} belum diatur oleh Admin` });
  }
  if (msg.startsWith('INTEGER_QTY_REQUIRED:')) {
    const [, name, unit] = msg.split(':');
    const label = unit ? `${name} (${unit})` : name;
    return sendJson(res, 400, { error: `Jumlah untuk satuan gabungan ${label} harus bilangan bulat` });
  }
  if (msg.startsWith('PRODUCT_NOT_FOUND:') || msg.startsWith('UNIT_NOT_FOUND:')) {
    return sendJson(res, 404, { error: 'Salah satu produk atau satuan tidak ditemukan di database' });
  }
  if (msg === 'INSUFFICIENT_CASH') {
    return sendJson(res, 400, { error: 'Uang diterima kurang dari total belanja' });
  }
  if (msg === 'EMPTY_CART' || msg === 'INVALID_ITEM') {
    return sendJson(res, 400, { error: 'Pesanan tidak valid' });
  }
  if (msg === 'TX_NOT_FOUND') {
    return sendJson(res, 404, { error: 'Transaksi tidak ditemukan' });
  }
  if (msg === 'TX_ALREADY_VOIDED') {
    return sendJson(res, 409, { error: 'Transaksi sudah dibatalkan' });
  }
  if (code === '23505') {
    return sendJson(res, 409, { error: 'Data sudah digunakan' });
  }

  console.error('[gcashier api error]', err);
  return sendJson(res, 500, { error: 'Terjadi kesalahan pada server' });
}

module.exports = { HttpError, sendJson, readBody, getQuery, getClientMeta, handleError };
