'use strict';

const { DEFAULT_SETTINGS } = require('./defaults');
const { normalizeUser } = require('./features');

function getConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !key) {
    const err = new Error('Konfigurasi SUPABASE_URL dan SUPABASE_SECRET_KEY belum diatur di Environment Variables.');
    err.code = 'MISSING_ENV';
    throw err;
  }
  return { url, key };
}

async function sbRequest(path, { method = 'GET', body, prefer } = {}) {
  const { url, key } = getConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = text; }
  }

  if (!res.ok) {
    const err = new Error((data && (data.message || data.error_description || data.error)) || `Supabase error (${res.status})`);
    err.status = res.status;
    err.code = data && data.code;
    err.details = data && data.details;
    throw err;
  }
  return data;
}

const select = (table, query = '') => sbRequest(`${table}${query ? `?${query}` : ''}`);

const insert = (table, rows, { upsert = false, onConflict } = {}) => {
  const params = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
  const prefer = upsert ? 'resolution=merge-duplicates,return=representation' : 'return=representation';
  return sbRequest(`${table}${params}`, { method: 'POST', body: rows, prefer });
};

const update = (table, filterQuery, patch) =>
  sbRequest(`${table}?${filterQuery}`, { method: 'PATCH', body: patch, prefer: 'return=representation' });

const remove = (table, filterQuery) =>
  sbRequest(`${table}?${filterQuery}`, { method: 'DELETE', prefer: 'return=representation' });

const rpc = (fnName, params = {}) =>
  sbRequest(`rpc/${fnName}`, { method: 'POST', body: params });

async function getSettings() {
  const rows = await select('store_settings', 'id=eq.1&select=name,address,phone,note');
  if (!Array.isArray(rows) || !rows.length) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...rows[0] };
}

function roundStock(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 1000) / 1000;
}

function floorStock(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n * 1000 + 1e-9) / 1000;
}

function floorWhole(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n + 1e-9);
}

function isWholeNumber(v) {
  return Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9;
}

function parseStockInput(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v < 0) return NaN;
    return Math.round(v * 1000) / 1000;
  }
  const s = String(v ?? '').trim().replace(',', '.');
  if (!s || !/^(?:\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 1000) / 1000;
}

async function getProducts() {
  const [prodRows, unitRows] = await Promise.all([
    select('products', 'select=id,name,unit,category,price,stock,sort_order,created_at&order=sort_order.asc,created_at.asc'),
    select('product_units', 'select=id,product_id,unit,price,conversion,is_base,sort_order&order=is_base.desc,sort_order.asc,created_at.asc')
      .catch(() => []),
  ]);

  const byProduct = new Map();
  for (const u of (Array.isArray(unitRows) ? unitRows : [])) {
    if (!byProduct.has(u.product_id)) byProduct.set(u.product_id, []);
    byProduct.get(u.product_id).push(u);
  }

  return (Array.isArray(prodRows) ? prodRows : []).map((p) => {
    const baseStock = roundStock(p.stock);
    const rawUnits = byProduct.get(p.id);
    const units = rawUnits && rawUnits.length
      ? rawUnits.map((u) => {
          const conv = Math.max(1, Number(u.conversion) || 1);
          return {
            id: u.id,
            product_id: p.id,
            unit: u.unit || '',
            price: Number(u.price) || Number(p.price) || 0,
            conversion: conv,
            is_base: Boolean(u.is_base),
            stock: conv === 1 ? baseStock : floorWhole(baseStock / conv),
          };
        })
      : [{
          id: `pu_${p.id}_base`,
          product_id: p.id,
          unit: p.unit || '',
          price: Number(p.price) || 0,
          conversion: 1,
          is_base: true,
          stock: baseStock,
        }];

    return {
      ...p,
      price: Number(p.price) || 0,
      stock: baseStock,
      units,
    };
  });
}

async function getPublicUsers() {
  const rows = await select('app_users', 'select=id,username,name,role,features,created_at&order=created_at.asc,id.asc');
  return Array.isArray(rows) ? rows.map(normalizeUser) : [];
}

function mapTx(row) {
  const total = Number(row.total) || 0;
  const discount = Math.max(0, Number(row.discount) || 0);
  return {
    no: row.no,
    date: row.created_at,
    cashier: row.cashier || '',
    cashierUsername: row.cashier_username || '',
    buyer: row.buyer || '',
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: total + discount,
    discount,
    total,
    cash: Number(row.cash) || 0,
    change: Number(row.change_amount) || 0,
    voided: Boolean(row.voided),
    voidedAt: row.voided_at || null,
    voidedBy: row.voided_by || null,
  };
}

async function getHistory(limit = 1000) {
  const rows = await select(
    'transactions',
    `select=no,created_at,cashier,cashier_username,buyer,items,discount,total,cash,change_amount,voided,voided_at,voided_by&order=created_at.desc&limit=${limit}`
  );
  return Array.isArray(rows) ? rows.map(mapTx) : [];
}

async function recordActivityLog({
  userId = null,
  username = '',
  name = '',
  category = 'auth',
  action = '',
  summary = '',
  details = {},
  ip = '',
  userAgent = '',
}) {
  try {
    await insert('activity_logs', [{
      user_id: userId,
      username: String(username || ''),
      name: String(name || ''),
      category: String(category || 'auth'),
      action: String(action || ''),
      summary: String(summary || ''),
      details: details && typeof details === 'object' ? details : {},
      ip: String(ip || ''),
      user_agent: String(userAgent || '').slice(0, 200),
    }]);
  } catch (err) {
    console.warn('[gcashier activity_log warn]', err && err.message);
  }
}

async function recordLoginLog({ userId = null, username = '', name = '', role = '', event = 'login_success', ip = '', userAgent = '' }) {
  const summaryMap = {
    login_success: 'Masuk ke sistem',
    login_failed: 'Percobaan masuk gagal',
    logout: 'Keluar dari sistem',
  };
  await recordActivityLog({
    userId,
    username,
    name,
    category: 'auth',
    action: event,
    summary: summaryMap[event] || event,
    details: role ? { role } : {},
    ip,
    userAgent,
  });
}

async function getActivityLogs(limit = 500) {
  const rows = await select(
    'activity_logs',
    `select=id,created_at,user_id,username,name,category,action,summary,details,ip,user_agent&order=created_at.desc,id.desc&limit=${limit}`
  );
  return Array.isArray(rows) ? rows : [];
}

async function getLoginLogs(limit = 500) {
  return getActivityLogs(limit);
}

async function getPurchases(limit = 500) {
  const rows = await select(
    'purchases',
    `select=id,batch_id,invoice_no,created_at,buyer_id,buyer_name,buyer_username,supplier,product_id,product_name,unit_id,unit,category,qty,conversion,added_base_stock,sell_price,cost,is_new_product,note&order=created_at.desc,id.asc&limit=${limit}`
  );
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    ...r,
    batch_id: r.batch_id || r.id,
    invoice_no: r.invoice_no || '',
    qty: roundStock(r.qty),
    conversion: Math.max(1, Number(r.conversion) || 1),
    added_base_stock: roundStock(r.added_base_stock),
    sell_price: Number(r.sell_price) || 0,
    cost: Number(r.cost) || 0,
    is_new_product: Boolean(r.is_new_product),
  }));
}

module.exports = {
  select, insert, update, remove, rpc,
  roundStock, floorStock, floorWhole, isWholeNumber, parseStockInput,
  getSettings, getProducts, getPublicUsers, getHistory, getPurchases,
  recordActivityLog, recordLoginLog, getActivityLogs, getLoginLogs,
};
