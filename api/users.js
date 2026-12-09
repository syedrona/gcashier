'use strict';

const crypto = require('crypto');
const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const {
  isLockedAdmin,
  sanitizeAssignableFeatures,
  DEFAULT_USER_FEATURES,
  formatFeatureLabels,
} = require('../lib/features');
const { sendJson, readBody, getQuery, getClientMeta, handleError } = require('../lib/http');

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(2).toString('hex');

module.exports = async function handler(req, res) {
  try {
    // Seluruh pengelolaan pengguna & hak akses fitur terkunci khusus Admin
    const actor = await auth.requireFeature(req, res, 'pengguna');
    if (!actor) return;
    const meta = getClientMeta(req);

    const logUser = (action, summary, details = {}) =>
      sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'user',
        action,
        summary,
        details,
        ...meta,
      });

    if (req.method === 'GET') {
      const users = await sb.getPublicUsers();
      return sendJson(res, 200, { users });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const name = String(body.name || '').trim();
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!name || !username) return sendJson(res, 400, { error: 'Lengkapi nama dan nama pengguna' });
      if (/\s/.test(username)) return sendJson(res, 400, { error: 'Nama pengguna tidak boleh mengandung spasi' });
      if (username.toLowerCase() === 'admin' || name.toLowerCase() === 'admin') {
        return sendJson(res, 400, { error: 'Nama "Admin" dicadangkan khusus untuk akun Admin utama' });
      }
      if (password.length < 4) return sendJson(res, 400, { error: 'Kata sandi minimal 4 karakter' });

      const existing = await sb.getPublicUsers();
      if (existing.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        return sendJson(res, 409, { error: 'Nama pengguna sudah digunakan' });
      }

      const features = Array.isArray(body.features)
        ? sanitizeAssignableFeatures(body.features)
        : [...DEFAULT_USER_FEATURES];

      const newId = uid('u');
      await sb.insert('app_users', [{
        id: newId,
        username,
        name,
        role: 'kasir',
        features,
        password_hash: auth.hashPassword(password),
      }]);

      await logUser(
        'user_create',
        `Menambah pengguna "${name}" (@${username}) dengan fitur: ${formatFeatureLabels(features)}`,
        { targetId: newId, username, name, features }
      );

      const users = await sb.getPublicUsers();
      return sendJson(res, 201, { users });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      const id = String(body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID pengguna wajib diisi' });

      const existing = await sb.getPublicUsers();
      const target = existing.find((u) => u.id === id);
      if (!target) return sendJson(res, 404, { error: 'Pengguna tidak ditemukan' });

      // Akun "Admin" terkunci permanen — tidak dapat diubah sama sekali
      if (isLockedAdmin(target)) {
        return sendJson(res, 403, { error: 'Akun Admin utama terkunci dan tidak dapat diubah sama sekali.' });
      }

      const patch = {};
      const profileChanges = [];
      let featuresChanged = false;
      let passwordChanged = false;

      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) return sendJson(res, 400, { error: 'Nama lengkap tidak boleh kosong' });
        if (name.toLowerCase() === 'admin') {
          return sendJson(res, 400, { error: 'Nama "Admin" dicadangkan khusus untuk akun Admin utama' });
        }
        patch.name = name;
        if (name !== target.name) profileChanges.push(`Nama "${target.name}" → "${name}"`);
      }
      if (body.username !== undefined) {
        const username = String(body.username).trim();
        if (!username || /\s/.test(username)) return sendJson(res, 400, { error: 'Nama pengguna tidak valid' });
        if (username.toLowerCase() === 'admin') {
          return sendJson(res, 400, { error: 'Nama pengguna "admin" dicadangkan khusus untuk akun Admin utama' });
        }
        if (existing.some((u) => u.id !== id && u.username.toLowerCase() === username.toLowerCase())) {
          return sendJson(res, 409, { error: 'Nama pengguna sudah digunakan' });
        }
        patch.username = username;
        if (username !== target.username) profileChanges.push(`Username @${target.username} → @${username}`);
      }
      if (body.features !== undefined) {
        if (!Array.isArray(body.features)) {
          return sendJson(res, 400, { error: 'Format daftar fitur tidak valid' });
        }
        // Fitur Pengguna & Pengaturan Toko dikunci khusus Admin, otomatis disaring
        const nextFeatures = sanitizeAssignableFeatures(body.features);
        patch.features = nextFeatures;
        const prevKey = JSON.stringify(target.features || []);
        const nextKey = JSON.stringify(nextFeatures);
        if (prevKey !== nextKey) featuresChanged = true;
      }
      if (body.password !== undefined) {
        const pw = String(body.password);
        if (pw.length < 4) return sendJson(res, 400, { error: 'Kata sandi minimal 4 karakter' });
        patch.password_hash = auth.hashPassword(pw);
        passwordChanged = true;
      }

      if (!Object.keys(patch).length) return sendJson(res, 400, { error: 'Tidak ada perubahan data' });

      await sb.update('app_users', `id=eq.${encodeURIComponent(id)}`, patch);

      const displayName = patch.name || target.name;
      if (featuresChanged) {
        await logUser(
          'user_features',
          `Mengubah akses fitur "${displayName}": ${formatFeatureLabels(patch.features)}`,
          { targetId: id, targetName: displayName, features: patch.features }
        );
      }
      if (passwordChanged) {
        await logUser(
          'user_password',
          `Mengganti kata sandi pengguna "${displayName}" (@${patch.username || target.username})`,
          { targetId: id, targetName: displayName }
        );
      }
      if (profileChanges.length) {
        await logUser(
          'user_update',
          `Mengubah data pengguna "${target.name}": ${profileChanges.join(', ')}`,
          { targetId: id, changes: profileChanges }
        );
      }

      const users = await sb.getPublicUsers();
      const currentUser = users.find((u) => u.id === actor.id) || actor;
      return sendJson(res, 200, { users, currentUser });
    }

    if (req.method === 'DELETE') {
      const q = getQuery(req);
      const body = await readBody(req);
      const id = String(q.id || body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID pengguna wajib diisi' });
      if (id === actor.id) return sendJson(res, 400, { error: 'Tidak dapat menghapus akun sendiri' });

      const existing = await sb.getPublicUsers();
      const target = existing.find((u) => u.id === id);
      if (!target) return sendJson(res, 404, { error: 'Pengguna tidak ditemukan' });
      if (isLockedAdmin(target)) {
        return sendJson(res, 403, { error: 'Akun Admin utama terkunci dan tidak dapat dihapus.' });
      }

      await sb.remove('app_users', `id=eq.${encodeURIComponent(id)}`);
      await logUser(
        'user_delete',
        `Menghapus pengguna "${target.name}" (@${target.username})`,
        { targetId: id, targetName: target.name, username: target.username }
      );

      const users = await sb.getPublicUsers();
      return sendJson(res, 200, { users });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
