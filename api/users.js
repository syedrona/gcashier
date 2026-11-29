'use strict';

const crypto = require('crypto');
const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, getQuery, handleError } = require('../lib/http');

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(2).toString('hex');

module.exports = async function handler(req, res) {
  try {
    // Seluruh pengelolaan pengguna (lihat, tambah, ubah, ganti sandi, hapus) khusus Admin
    const admin = await auth.requireAdmin(req, res);
    if (!admin) return;

    if (req.method === 'GET') {
      const users = await sb.getPublicUsers();
      return sendJson(res, 200, { users });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const name = String(body.name || '').trim();
      const username = String(body.username || '').trim();
      const role = body.role === 'admin' ? 'admin' : 'kasir';
      const password = String(body.password || '');

      if (!name || !username) return sendJson(res, 400, { error: 'Lengkapi nama dan nama pengguna' });
      if (/\s/.test(username)) return sendJson(res, 400, { error: 'Nama pengguna tidak boleh mengandung spasi' });
      if (password.length < 4) return sendJson(res, 400, { error: 'Kata sandi minimal 4 karakter' });

      const existing = await sb.getPublicUsers();
      if (existing.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        return sendJson(res, 409, { error: 'Nama pengguna sudah digunakan' });
      }

      await sb.insert('app_users', [{
        id: uid('u'),
        username,
        name,
        role,
        password_hash: auth.hashPassword(password),
      }]);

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

      const patch = {};
      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) return sendJson(res, 400, { error: 'Nama lengkap tidak boleh kosong' });
        patch.name = name;
      }
      if (body.username !== undefined) {
        const username = String(body.username).trim();
        if (!username || /\s/.test(username)) return sendJson(res, 400, { error: 'Nama pengguna tidak valid' });
        if (existing.some((u) => u.id !== id && u.username.toLowerCase() === username.toLowerCase())) {
          return sendJson(res, 409, { error: 'Nama pengguna sudah digunakan' });
        }
        patch.username = username;
      }
      if (body.role !== undefined) {
        const nextRole = body.role === 'admin' ? 'admin' : 'kasir';
        const adminCount = existing.filter((u) => u.role === 'admin').length;
        if (target.role === 'admin' && nextRole !== 'admin' && adminCount <= 1) {
          return sendJson(res, 400, { error: 'Harus ada minimal satu Admin' });
        }
        patch.role = nextRole;
      }
      if (body.password !== undefined) {
        const pw = String(body.password);
        if (pw.length < 4) return sendJson(res, 400, { error: 'Kata sandi minimal 4 karakter' });
        patch.password_hash = auth.hashPassword(pw);
      }

      if (!Object.keys(patch).length) return sendJson(res, 400, { error: 'Tidak ada perubahan data' });

      await sb.update('app_users', `id=eq.${encodeURIComponent(id)}`, patch);
      const users = await sb.getPublicUsers();
      const currentUser = users.find((u) => u.id === admin.id) || admin;
      return sendJson(res, 200, { users, currentUser });
    }

    if (req.method === 'DELETE') {
      const q = getQuery(req);
      const body = await readBody(req);
      const id = String(q.id || body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID pengguna wajib diisi' });
      if (id === admin.id) return sendJson(res, 400, { error: 'Tidak dapat menghapus akun sendiri' });

      const existing = await sb.getPublicUsers();
      const target = existing.find((u) => u.id === id);
      if (!target) return sendJson(res, 404, { error: 'Pengguna tidak ditemukan' });
      if (target.role === 'admin' && existing.filter((u) => u.role === 'admin').length <= 1) {
        return sendJson(res, 400, { error: 'Harus ada minimal satu Admin' });
      }

      await sb.remove('app_users', `id=eq.${encodeURIComponent(id)}`);
      const users = await sb.getPublicUsers();
      return sendJson(res, 200, { users });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
