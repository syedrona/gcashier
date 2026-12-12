'use strict';

const crypto = require('crypto');
const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { DEFAULT_PRODUCTS } = require('../lib/defaults');
const { sendJson, readBody, getQuery, getClientMeta, handleError } = require('../lib/http');

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(2).toString('hex');
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const fmtNum = (n) => sb.roundStock(n).toLocaleString('id-ID', { useGrouping: false, maximumFractionDigits: 3 });

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const user = await auth.requireAnyFeature(req, res, ['beranda', 'pantauan', 'pembelian', 'kasir', 'riwayat', 'produk']);
      if (!user) return;
      const products = await sb.getProducts();
      return sendJson(res, 200, { products });
    }

    // Semua mutasi produk, stok & satuan memerlukan fitur 'produk'
    const actor = await auth.requireFeature(req, res, 'produk');
    if (!actor) return;
    const meta = getClientMeta(req);

    const logProduct = (action, summary, details = {}) =>
      sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'product',
        action,
        summary,
        details,
        ...meta,
      });

    if (req.method === 'POST') {
      const body = await readBody(req);

      if (body.action === 'reset') {
        await sb.remove('products', 'id=not.is.null');
        await sb.insert('products', DEFAULT_PRODUCTS);
        await sb.insert(
          'product_units',
          DEFAULT_PRODUCTS.map((p) => ({
            id: `pu_${p.id}_base`,
            product_id: p.id,
            unit: p.unit,
            price: p.price,
            conversion: 1,
            is_base: true,
            sort_order: 0,
          }))
        );
        await logProduct('product_reset', 'Mereset daftar produk ke data bawaan');
        const products = await sb.getProducts();
        return sendJson(res, 200, { products });
      }

      if (body.action === 'restock') {
        const id = String(body.id || '').trim();
        const unitId = body.unitId ? String(body.unitId).trim() : null;
        const add = sb.parseStockInput(body.add);
        if (!id || !Number.isFinite(add) || add <= 0) {
          return sendJson(res, 400, { error: 'Masukkan jumlah stok lebih dari 0' });
        }

        const rows = await sb.select('products', `id=eq.${encodeURIComponent(id)}&select=id,name,unit,stock`);
        if (!rows || !rows.length) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
        const prod = rows[0];
        const prevStock = sb.roundStock(prod.stock);

        let conversion = 1;
        let unitName = prod.unit || 'satuan dasar';
        if (unitId) {
          const urows = await sb.select(
            'product_units',
            `id=eq.${encodeURIComponent(unitId)}&product_id=eq.${encodeURIComponent(id)}&select=id,unit,conversion`
          );
          if (urows && urows.length) {
            conversion = Math.max(1, Number(urows[0].conversion) || 1);
            unitName = urows[0].unit || unitName;
          }
        }

        if (conversion > 1 && !sb.isWholeNumber(add)) {
          return sendJson(res, 400, { error: `Jumlah restok untuk satuan gabungan (${unitName}) harus bilangan bulat` });
        }

        const addBase = sb.roundStock(add * conversion);
        if (addBase <= 0) return sendJson(res, 400, { error: 'Masukkan jumlah stok lebih dari 0' });
        const nextStock = sb.roundStock(prevStock + addBase);
        await sb.update('products', `id=eq.${encodeURIComponent(id)}`, { stock: nextStock });

        const unitDesc = conversion > 1
          ? `+${fmtNum(add)} ${unitName} (+${fmtNum(addBase)} ${prod.unit || 'dasar'})`
          : `+${fmtNum(add)} ${unitName}`;
        await logProduct(
          'product_restock',
          `Restok "${prod.name}": ${unitDesc} (stok dasar ${fmtNum(prevStock)} → ${fmtNum(nextStock)})`,
          { productId: prod.id, productName: prod.name, add, unit: unitName, conversion, prevStock, nextStock }
        );

        const products = await sb.getProducts();
        return sendJson(res, 200, { products, addedBase: addBase, nextStock });
      }

      if (body.action === 'add_unit') {
        const productId = String(body.productId || '').trim();
        const unit = String(body.unit || '').trim();
        const price = Math.floor(Number(body.price) || 0);
        const conversion = Math.floor(Number(body.conversion) || 0);
        if (!productId || !unit || price < 0 || conversion < 1) {
          return sendJson(res, 400, { error: 'Lengkapi nama satuan, isi per satuan (≥ 1), dan harga (≥ 0)' });
        }

        const prows = await sb.select('products', `id=eq.${encodeURIComponent(productId)}&select=id,name,unit,stock`);
        if (!prows || !prows.length) return sendJson(res, 404, { error: 'Produk induk tidak ditemukan' });
        const prod = prows[0];

        const existingUnits = await sb.select(
          'product_units',
          `product_id=eq.${encodeURIComponent(productId)}&select=id,sort_order`
        );
        const maxOrder = (existingUnits || []).reduce((m, u) => Math.max(m, Number(u.sort_order) || 0), 0);

        await sb.insert('product_units', [{
          id: uid('pu_'),
          product_id: productId,
          unit,
          price,
          conversion,
          is_base: false,
          sort_order: maxOrder + 1,
        }]);

        // Jika pengguna sekaligus mengisi stok target untuk satuan baru ini
        if (body.stock !== undefined && body.stock !== '' && body.stock !== null) {
          const targetUnitStock = sb.parseStockInput(body.stock);
          if (!Number.isFinite(targetUnitStock) || targetUnitStock < 0) {
            return sendJson(res, 400, { error: 'Stok tidak valid' });
          }
          if (conversion > 1 && !sb.isWholeNumber(targetUnitStock)) {
            return sendJson(res, 400, { error: 'Stok satuan gabungan harus bilangan bulat' });
          }
          await sb.update('products', `id=eq.${encodeURIComponent(productId)}`, {
            stock: sb.roundStock(targetUnitStock * conversion),
          });
        }

        await logProduct(
          'unit_create',
          `Menambah satuan "${unit}" (isi ${conversion} × ${prod.unit || 'dasar'}, harga ${price > 0 ? rp(price) : 'belum diatur'}) pada "${prod.name}"`,
          { productId: prod.id, productName: prod.name, unit, conversion, price }
        );

        const products = await sb.getProducts();
        return sendJson(res, 201, { products });
      }

      if (body.action === 'update_unit') {
        const unitId = String(body.unitId || '').trim();
        if (!unitId) return sendJson(res, 400, { error: 'ID satuan wajib diisi' });

        const urows = await sb.select(
          'product_units',
          `id=eq.${encodeURIComponent(unitId)}&select=id,product_id,unit,price,conversion,is_base`
        );
        if (!urows || !urows.length) return sendJson(res, 404, { error: 'Satuan tidak ditemukan' });
        const cur = urows[0];

        const prows = await sb.select('products', `id=eq.${encodeURIComponent(cur.product_id)}&select=id,name,unit,stock`);
        const prod = (prows && prows[0]) || { id: cur.product_id, name: cur.product_id, unit: '', stock: 0 };
        const prevBaseStock = sb.roundStock(prod.stock);

        const unitPatch = {};
        const changes = [];
        if (body.unit !== undefined) {
          const u = String(body.unit).trim();
          if (!cur.is_base && !u) return sendJson(res, 400, { error: 'Nama satuan tidak boleh kosong' });
          unitPatch.unit = u;
          if (u !== cur.unit) changes.push(`Satuan "${cur.unit}" → "${u}"`);
        }
        if (body.price !== undefined) {
          const price = Math.floor(Number(body.price) || 0);
          if (price < 0) return sendJson(res, 400, { error: 'Harga tidak boleh negatif' });
          unitPatch.price = price;
          if (price !== Number(cur.price)) changes.push(`Harga ${rp(cur.price)} → ${rp(price)}`);
        }
        let nextConv = Number(cur.conversion) || 1;
        if (body.conversion !== undefined && !cur.is_base) {
          const conv = Math.floor(Number(body.conversion) || 0);
          if (conv < 1) return sendJson(res, 400, { error: 'Isi per satuan minimal 1' });
          unitPatch.conversion = conv;
          if (conv !== nextConv) changes.push(`Isi ${nextConv} → ${conv}`);
          nextConv = conv;
        }

        if (Object.keys(unitPatch).length) {
          await sb.update('product_units', `id=eq.${encodeURIComponent(unitId)}`, unitPatch);
        }

        const prodPatch = {};
        if (cur.is_base) {
          if (unitPatch.unit !== undefined) prodPatch.unit = unitPatch.unit;
          if (unitPatch.price !== undefined) prodPatch.price = unitPatch.price;
        }
        if (body.stock !== undefined) {
          const st = sb.parseStockInput(body.stock);
          if (!Number.isFinite(st) || st < 0) return sendJson(res, 400, { error: 'Stok tidak valid' });
          if (nextConv > 1) {
            if (!sb.isWholeNumber(st)) {
              return sendJson(res, 400, { error: `Stok satuan gabungan (${unitPatch.unit || cur.unit}) harus bilangan bulat` });
            }
            const stInt = Math.round(st);
            const prevWhole = sb.floorWhole(prevBaseStock / nextConv);
            const remainder = sb.roundStock(prevBaseStock - prevWhole * nextConv);
            const nextBaseStock = sb.roundStock(stInt * nextConv + remainder);
            prodPatch.stock = nextBaseStock;
            const remTxt = remainder > 0 ? ` + sisa ${fmtNum(remainder)} ${prod.unit || 'dasar'}` : '';
            changes.push(`Stok ${unitPatch.unit || cur.unit} jadi ${stInt}${remTxt} (dasar ${fmtNum(prevBaseStock)} → ${fmtNum(nextBaseStock)})`);
          } else {
            const nextBaseStock = sb.roundStock(st);
            prodPatch.stock = nextBaseStock;
            changes.push(`Stok ${unitPatch.unit || cur.unit} jadi ${fmtNum(st)} (dasar ${fmtNum(prevBaseStock)} → ${fmtNum(nextBaseStock)})`);
          }
        }
        if (Object.keys(prodPatch).length) {
          await sb.update('products', `id=eq.${encodeURIComponent(cur.product_id)}`, prodPatch);
        }

        if (changes.length) {
          await logProduct(
            'unit_update',
            `Mengubah satuan "${cur.unit}" pada "${prod.name}": ${changes.join(', ')}`,
            { productId: prod.id, productName: prod.name, unitId, changes }
          );
        }

        const products = await sb.getProducts();
        return sendJson(res, 200, { products });
      }

      if (body.action === 'delete_unit') {
        const unitId = String(body.unitId || '').trim();
        if (!unitId) return sendJson(res, 400, { error: 'ID satuan wajib diisi' });
        const urows = await sb.select('product_units', `id=eq.${encodeURIComponent(unitId)}&select=id,product_id,unit,is_base`);
        if (!urows || !urows.length) return sendJson(res, 404, { error: 'Satuan tidak ditemukan' });
        if (urows[0].is_base) return sendJson(res, 400, { error: 'Satuan dasar tidak dapat dihapus terpisah' });

        const prows = await sb.select('products', `id=eq.${encodeURIComponent(urows[0].product_id)}&select=id,name`);
        const prodName = (prows && prows[0] && prows[0].name) || urows[0].product_id;

        await sb.remove('product_units', `id=eq.${encodeURIComponent(unitId)}`);
        await logProduct(
          'unit_delete',
          `Menghapus satuan "${urows[0].unit}" dari "${prodName}"`,
          { productId: urows[0].product_id, productName: prodName, unit: urows[0].unit }
        );

        const products = await sb.getProducts();
        return sendJson(res, 200, { products });
      }

      // Tambah produk baru
      const name = String(body.name || '').trim();
      const unit = String(body.unit || '').trim();
      const category = String(body.category || '').trim() || 'Lainnya';
      const price = Math.max(0, Math.floor(Number(body.price) || 0));
      const parsedStock = body.stock === undefined || body.stock === '' || body.stock === null
        ? 0
        : sb.parseStockInput(body.stock);
      if (!Number.isFinite(parsedStock) || parsedStock < 0) {
        return sendJson(res, 400, { error: 'Stok tidak valid' });
      }
      const stock = parsedStock;
      if (!name) return sendJson(res, 400, { error: 'Nama barang wajib diisi' });

      const existing = await sb.getProducts();
      const maxOrder = existing.reduce((m, p) => Math.max(m, Number(p.sort_order) || 0), 0);
      const pid = uid('p');
      const created = await sb.insert('products', [{
        id: pid,
        name,
        unit,
        category,
        price,
        stock,
        sort_order: maxOrder + 1,
      }]);
      await sb.insert('product_units', [{
        id: `pu_${pid}_base`,
        product_id: pid,
        unit,
        price,
        conversion: 1,
        is_base: true,
        sort_order: 0,
      }]);

      await logProduct(
        'product_create',
        `Menambah produk "${name}" (${unit || 'tanpa satuan'}, kategori ${category}, stok ${fmtNum(stock)}, harga ${price > 0 ? rp(price) : 'belum diatur'})`,
        { productId: pid, name, unit, category, price, stock }
      );

      const products = await sb.getProducts();
      return sendJson(res, 201, { product: created[0], products });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      const id = String(body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID produk wajib diisi' });

      const prevRows = await sb.select('products', `id=eq.${encodeURIComponent(id)}&select=id,name,unit,category,price,stock`);
      if (!prevRows || !prevRows.length) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });
      const prev = prevRows[0];

      const patch = {};
      const changes = [];
      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) return sendJson(res, 400, { error: 'Nama barang tidak boleh kosong' });
        patch.name = name;
        if (name !== prev.name) changes.push(`Nama "${prev.name}" → "${name}"`);
      }
      if (body.unit !== undefined) {
        const u = String(body.unit).trim();
        patch.unit = u;
        if (u !== prev.unit) changes.push(`Satuan "${prev.unit || '—'}" → "${u || '—'}"`);
      }
      if (body.category !== undefined) {
        const cat = String(body.category).trim() || 'Lainnya';
        patch.category = cat;
        if (cat !== prev.category) changes.push(`Kategori "${prev.category}" → "${cat}"`);
      }
      if (body.price !== undefined) {
        const price = Math.floor(Number(body.price) || 0);
        if (price < 0) return sendJson(res, 400, { error: 'Harga tidak boleh negatif' });
        patch.price = price;
        if (price !== Number(prev.price)) changes.push(`Harga ${rp(prev.price)} → ${rp(price)}`);
      }
      if (body.stock !== undefined) {
        const stock = sb.parseStockInput(body.stock);
        if (!Number.isFinite(stock) || stock < 0) return sendJson(res, 400, { error: 'Stok tidak valid' });
        patch.stock = stock;
        const prevStock = sb.roundStock(prev.stock);
        if (stock !== prevStock) changes.push(`Stok ${fmtNum(prevStock)} → ${fmtNum(stock)}`);
      }
      if (!Object.keys(patch).length) return sendJson(res, 400, { error: 'Tidak ada perubahan data' });

      const updated = await sb.update('products', `id=eq.${encodeURIComponent(id)}`, patch);
      if (!updated || !updated.length) return sendJson(res, 404, { error: 'Produk tidak ditemukan' });

      // Sinkronkan perubahan unit/harga satuan dasar di product_units
      if (patch.unit !== undefined || patch.price !== undefined) {
        const basePatch = {};
        if (patch.unit !== undefined) basePatch.unit = patch.unit;
        if (patch.price !== undefined) basePatch.price = patch.price;
        await sb.update('product_units', `product_id=eq.${encodeURIComponent(id)}&is_base=eq.true`, basePatch);
      }

      if (changes.length) {
        await logProduct(
          'product_update',
          `Mengubah produk "${prev.name}": ${changes.join(', ')}`,
          { productId: id, productName: prev.name, changes }
        );
      }

      const products = await sb.getProducts();
      return sendJson(res, 200, { product: updated[0], products });
    }

    if (req.method === 'DELETE') {
      const q = getQuery(req);
      const body = await readBody(req);
      const id = String(q.id || body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID produk wajib diisi' });

      const prevRows = await sb.select('products', `id=eq.${encodeURIComponent(id)}&select=id,name,category,stock`);
      const prev = prevRows && prevRows[0];

      await sb.remove('products', `id=eq.${encodeURIComponent(id)}`);
      if (prev) {
        await logProduct(
          'product_delete',
          `Menghapus produk "${prev.name}" (kategori ${prev.category}, stok terakhir ${fmtNum(prev.stock)})`,
          { productId: id, productName: prev.name }
        );
      }

      const products = await sb.getProducts();
      return sendJson(res, 200, { products });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
