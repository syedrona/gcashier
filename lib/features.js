'use strict';

const ALL_FEATURES = [
  'beranda',
  'pantauan',
  'pembelian',
  'kasir',
  'riwayat',
  'produk',
  'pengguna',
  'pengaturan',
];

const ADMIN_ONLY_FEATURES = ['pengguna', 'pengaturan'];

const ASSIGNABLE_FEATURES = [
  'beranda',
  'pantauan',
  'pembelian',
  'kasir',
  'riwayat',
  'produk',
];

const DEFAULT_USER_FEATURES = [
  'beranda',
  'pantauan',
  'kasir',
  'riwayat',
  'produk',
];

const FEATURE_LABELS = {
  beranda: 'Beranda',
  pantauan: 'Penjualan',
  pembelian: 'Pembelian',
  kasir: 'Kasir',
  riwayat: 'Riwayat Transaksi',
  produk: 'Pengelolaan Produk',
  pengguna: 'Pengguna',
  pengaturan: 'Pengaturan Toko',
};

function isLockedAdmin(user) {
  if (!user) return false;
  const id = String(user.id || '').trim();
  const username = String(user.username || '').trim().toLowerCase();
  const name = String(user.name || '').trim().toLowerCase();
  return id === 'u1' || username === 'admin' || name === 'admin';
}

function sanitizeAssignableFeatures(rawFeatures) {
  if (!Array.isArray(rawFeatures)) return [...DEFAULT_USER_FEATURES];
  const allowed = new Set(ASSIGNABLE_FEATURES);
  const picked = new Set();
  for (const f of rawFeatures) {
    const key = String(f || '').trim();
    if (allowed.has(key)) picked.add(key);
  }
  return ASSIGNABLE_FEATURES.filter((f) => picked.has(f));
}

function normalizeUserFeatures(user, rawFeatures) {
  if (isLockedAdmin(user)) return [...ALL_FEATURES];
  if (rawFeatures === undefined || rawFeatures === null) {
    return [...DEFAULT_USER_FEATURES];
  }
  return sanitizeAssignableFeatures(rawFeatures);
}

function normalizeUser(row) {
  if (!row) return null;
  const lockedAdmin = isLockedAdmin(row);
  const features = normalizeUserFeatures(row, row.features);
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: lockedAdmin ? 'admin' : 'kasir',
    features,
    locked: lockedAdmin,
    created_at: row.created_at,
  };
}

function hasFeature(user, feature) {
  if (!user) return false;
  if (isLockedAdmin(user)) return ALL_FEATURES.includes(feature);
  const list = Array.isArray(user.features) ? user.features : normalizeUserFeatures(user, user.features);
  return list.includes(feature);
}

function hasAnyFeature(user, features) {
  if (!user || !Array.isArray(features)) return false;
  return features.some((f) => hasFeature(user, f));
}

function formatFeatureLabels(features) {
  if (!Array.isArray(features) || !features.length) return 'Tidak ada fitur aktif';
  return features.map((f) => FEATURE_LABELS[f] || f).join(', ');
}

module.exports = {
  ALL_FEATURES,
  ADMIN_ONLY_FEATURES,
  ASSIGNABLE_FEATURES,
  DEFAULT_USER_FEATURES,
  FEATURE_LABELS,
  isLockedAdmin,
  sanitizeAssignableFeatures,
  normalizeUserFeatures,
  normalizeUser,
  hasFeature,
  hasAnyFeature,
  formatFeatureLabels,
};
