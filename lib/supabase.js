'use strict';

const { DEFAULT_SETTINGS } = require('./defaults');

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

async function getProducts() {
  const rows = await select('products', 'select=id,name,unit,category,price,stock,sort_order&order=sort_order.asc,created_at.asc');
  return Array.isArray(rows) ? rows : [];
}

async function getPublicUsers() {
  const rows = await select('app_users', 'select=id,username,name,role,created_at&order=created_at.asc,id.asc');
  return Array.isArray(rows) ? rows : [];
}

function mapTx(row) {
  return {
    no: row.no,
    date: row.created_at,
    cashier: row.cashier || '',
    cashierUsername: row.cashier_username || '',
    items: Array.isArray(row.items) ? row.items : [],
    total: Number(row.total) || 0,
    cash: Number(row.cash) || 0,
    change: Number(row.change_amount) || 0,
    voided: Boolean(row.voided),
    voidedAt: row.voided_at || null,
    voidedBy: row.voided_by || null,
  };
}

async function getHistory(limit = 500) {
  const rows = await select(
    'transactions',
    `select=no,created_at,cashier,cashier_username,items,total,cash,change_amount,voided,voided_at,voided_by&order=created_at.desc&limit=${limit}`
  );
  return Array.isArray(rows) ? rows.map(mapTx) : [];
}

module.exports = {
  select, insert, update, remove, rpc,
  getSettings, getProducts, getPublicUsers, getHistory,
};
