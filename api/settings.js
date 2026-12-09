'use strict';

const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, getClientMeta, handleError } = require('../lib/http');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const settings = await sb.getSettings();
      return sendJson(res, 200, { settings });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const actor = await auth.requireFeature(req, res, 'pengaturan');
      if (!actor) return;

      const body = await readBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Nama toko wajib diisi' });

      const prev = await sb.getSettings();
      const row = {
        id: 1,
        name,
        address: String(body.address || '').trim(),
        phone: String(body.phone || '').trim(),
        note: String(body.note || '').trim(),
        updated_at: new Date().toISOString(),
      };
      await sb.insert('store_settings', [row], { upsert: true, onConflict: 'id' });
      const settings = await sb.getSettings();

      const changes = [];
      if (row.name !== prev.name) changes.push(`Nama "${prev.name}" → "${row.name}"`);
      if (row.address !== prev.address) changes.push('Alamat diperbarui');
      if (row.phone !== prev.phone) changes.push(`Telepon "${prev.phone || '—'}" → "${row.phone || '—'}"`);
      if (row.note !== prev.note) changes.push('Catatan kaki struk diperbarui');

      const meta = getClientMeta(req);
      await sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'settings',
        action: 'settings_update',
        summary: changes.length
          ? `Memperbarui pengaturan toko: ${changes.join(', ')}`
          : `Menyimpan pengaturan toko "${row.name}"`,
        details: { name: row.name, changes },
        ...meta,
      });

      return sendJson(res, 200, { settings });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
