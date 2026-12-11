'use strict';

const crypto = require('crypto');
const sb = require('../lib/supabase');
const auth = require('../lib/auth');
const { sendJson, readBody, getClientMeta, handleError } = require('../lib/http');

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(2).toString('hex');
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const fmtNum = (n) => sb.roundStock(n).toLocaleString('id-ID', { useGrouping: false, maximumFractionDigits: 3 });

function distinctSuppliers(purchases) {
  return [...new Set((purchases || []).map((p) => String(p.supplier || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'id'));
}

module.exports = async function handler(req, res) {
  try {
    const actor = await auth.requireFeature(req, res, 'pembelian');
    if (!actor) return;

    if (req.method === 'GET') {
      const [purchases, products] = await Promise.all([sb.getPurchases(500), sb.getProducts()]);
      return sendJson(res, 200, {
        purchases,
        suppliers: distinctSuppliers(purchases),
        products,
      });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const supplier = String(body.supplier || '').trim();
      const name = String(body.name || '').trim();
      const unitInput = String(body.unit || '').trim();
      const category = String(body.category || '').trim() || 'Lainnya';
      const note = String(body.note || '').trim();
      const hasPriceInput = body.price !== undefined && body.price !== '' && body.price !== null;
      const price = Math.max(0, Math.floor(Number(body.price) || 0));
      const cost = Math.max(0, Math.floor(Number(body.cost) || 0));
      const qty = sb.parseStockInput(body.stock !== undefined ? body.stock : body.qty);

      if (!supplier) return sendJson(res, 400, { error: 'Nama supplier wajib diisi' });
      if (!Number.isFinite(qty) || qty <= 0) {
        return sendJson(res, 400, { error: 'Masukkan jumlah stok masuk lebih dari 0 (bisa desimal)' });
      }

      const existingProducts = await sb.getProducts();
      let matchedProduct = null;
      const reqProductId = String(body.productId || '').trim();
      if (reqProductId) {
        matchedProduct = existingProducts.find((p) => p.id === reqProductId) || null;
      }
      if (!matchedProduct && name) {
        matchedProduct = existingProducts.find(
          (p) => p.name.trim().toLowerCase() === name.toLowerCase()
        ) || null;
      }

      const meta = getClientMeta(req);
      const purchaseId = uid('pb_');

      if (matchedProduct) {
        // Produk sudah ada -> tambahkan stok (mendukung satuan dasar maupun satuan terhubung)
        const units = Array.isArray(matchedProduct.units) ? matchedProduct.units : [];
        const reqUnitId = String(body.unitId || '').trim();
        let targetUnit = reqUnitId ? units.find((u) => u.id === reqUnitId) : null;
        if (!targetUnit && unitInput) {
          targetUnit = units.find((u) => u.unit.trim().toLowerCase() === unitInput.toLowerCase()) || null;
        }
        if (!targetUnit) {
          targetUnit = units.find((u) => u.is_base) || units[0] || {
            id: `pu_${matchedProduct.id}_base`,
            unit: matchedProduct.unit || unitInput,
            price: matchedProduct.price,
            conversion: 1,
            is_base: true,
          };
        }

        const conversion = Math.max(1, Number(targetUnit.conversion) || 1);
        const addedBase = sb.roundStock(qty * conversion);
        const prevStock = sb.roundStock(matchedProduct.stock);
        const nextStock = sb.roundStock(prevStock + addedBase);

        const prodPatch = { stock: nextStock };
        if (category && category !== matchedProduct.category && body.category !== undefined && String(body.category).trim()) {
          prodPatch.category = category;
        }
        let finalSellPrice = Number(targetUnit.price) || 0;
        if (hasPriceInput && price !== finalSellPrice) {
          finalSellPrice = price;
          await sb.update('product_units', `id=eq.${encodeURIComponent(targetUnit.id)}`, { price });
          if (targetUnit.is_base) prodPatch.price = price;
        }

        await sb.update('products', `id=eq.${encodeURIComponent(matchedProduct.id)}`, prodPatch);

        const purchaseRow = {
          id: purchaseId,
          buyer_id: actor.id,
          buyer_name: actor.name,
          buyer_username: actor.username,
          supplier,
          product_id: matchedProduct.id,
          product_name: matchedProduct.name,
          unit_id: targetUnit.id,
          unit: targetUnit.unit || unitInput || '',
          category: prodPatch.category || matchedProduct.category,
          qty,
          conversion,
          added_base_stock: addedBase,
          sell_price: finalSellPrice,
          cost,
          is_new_product: false,
          note,
        };
        await sb.insert('purchases', [purchaseRow]);

        const unitDesc = conversion > 1
          ? `+${fmtNum(qty)} ${purchaseRow.unit || 'satuan'} (+${fmtNum(addedBase)} ${matchedProduct.unit || 'dasar'})`
          : `+${fmtNum(qty)} ${purchaseRow.unit || 'satuan'}`;

        await sb.recordActivityLog({
          userId: actor.id,
          username: actor.username,
          name: actor.name,
          category: 'purchase',
          action: 'purchase_restock',
          summary: `Pembelian dari "${supplier}": "${matchedProduct.name}" ${unitDesc} (stok ${fmtNum(prevStock)} → ${fmtNum(nextStock)}), biaya ${rp(cost)}`,
          details: {
            purchaseId,
            supplier,
            productId: matchedProduct.id,
            productName: matchedProduct.name,
            qty,
            unit: purchaseRow.unit,
            conversion,
            addedBase,
            prevStock,
            nextStock,
            cost,
          },
          ...meta,
        });

        const [purchases, products] = await Promise.all([sb.getPurchases(500), sb.getProducts()]);
        return sendJson(res, 201, {
          purchase: purchaseRow,
          purchases,
          suppliers: distinctSuppliers(purchases),
          products,
        });
      }

      // Produk baru -> otomatis buat produk + satuan dasar di Pengelolaan Produk
      if (!name) return sendJson(res, 400, { error: 'Nama barang wajib diisi' });

      const maxOrder = existingProducts.reduce((m, p) => Math.max(m, Number(p.sort_order) || 0), 0);
      const pid = uid('p');
      const baseUnitId = `pu_${pid}_base`;

      await sb.insert('products', [{
        id: pid,
        name,
        unit: unitInput,
        category,
        price,
        stock: qty,
        sort_order: maxOrder + 1,
      }]);
      await sb.insert('product_units', [{
        id: baseUnitId,
        product_id: pid,
        unit: unitInput,
        price,
        conversion: 1,
        is_base: true,
        sort_order: 0,
      }]);

      const purchaseRow = {
        id: purchaseId,
        buyer_id: actor.id,
        buyer_name: actor.name,
        buyer_username: actor.username,
        supplier,
        product_id: pid,
        product_name: name,
        unit_id: baseUnitId,
        unit: unitInput,
        category,
        qty,
        conversion: 1,
        added_base_stock: qty,
        sell_price: price,
        cost,
        is_new_product: true,
        note,
      };
      await sb.insert('purchases', [purchaseRow]);

      await sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'purchase',
        action: 'purchase_new_product',
        summary: `Pembelian produk baru dari "${supplier}": "${name}" (${unitInput || 'tanpa satuan'}, stok +${fmtNum(qty)}, harga jual ${price > 0 ? rp(price) : 'belum diatur'}), biaya ${rp(cost)}`,
        details: {
          purchaseId,
          supplier,
          productId: pid,
          productName: name,
          qty,
          unit: unitInput,
          category,
          sellPrice: price,
          cost,
        },
        ...meta,
      });

      const [purchases, products] = await Promise.all([sb.getPurchases(500), sb.getProducts()]);
      return sendJson(res, 201, {
        purchase: purchaseRow,
        purchases,
        suppliers: distinctSuppliers(purchases),
        products,
      });
    }

    return sendJson(res, 405, { error: 'Method tidak diizinkan' });
  } catch (err) {
    return handleError(res, err);
  }
};
