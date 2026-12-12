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
      const invoiceNo = String(body.invoiceNo || body.invoice_no || '').trim();
      const note = String(body.note || '').trim();

      if (!supplier) return sendJson(res, 400, { error: 'Nama supplier wajib diisi' });

      // Dukung multi-item (body.items) maupun single-item (kompatibilitas)
      const rawItems = Array.isArray(body.items) ? body.items : [body];
      if (!rawItems.length) {
        return sendJson(res, 400, { error: 'Tambahkan minimal satu item barang' });
      }

      // Validasi seluruh item terlebih dahulu sebelum menulis ke database
      const normalizedItems = [];
      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i] || {};
        const name = String(it.name || '').trim();
        const productId = String(it.productId || '').trim();
        const unitId = String(it.unitId || '').trim();
        const unitInput = String(it.unit || '').trim();
        const category = String(it.category || '').trim() || 'Lainnya';
        const hasCategoryInput = it.category !== undefined && String(it.category).trim() !== '';
        const hasPriceInput = it.price !== undefined && it.price !== '' && it.price !== null;
        const price = Math.max(0, Math.floor(Number(it.price) || 0));
        const cost = Math.max(0, Math.floor(Number(it.cost) || 0));
        const qty = sb.parseStockInput(it.stock !== undefined ? it.stock : it.qty);

        if (!productId && !name) {
          return sendJson(res, 400, { error: `Item #${i + 1}: Nama barang wajib diisi` });
        }
        if (!Number.isFinite(qty) || qty <= 0) {
          return sendJson(res, 400, { error: `Item #${i + 1}: Masukkan jumlah stok masuk lebih dari 0` });
        }

        normalizedItems.push({
          name,
          productId,
          unitId,
          unitInput,
          category,
          hasCategoryInput,
          hasPriceInput,
          price,
          cost,
          qty,
        });
      }

      const existingProducts = await sb.getProducts();

      // Validasi seluruh satuan gabungan harus bilangan bulat sebelum mengubah database
      for (let i = 0; i < normalizedItems.length; i++) {
        const it = normalizedItems[i];
        let matched = it.productId ? existingProducts.find((p) => p.id === it.productId) || null : null;
        if (!matched && it.name) {
          matched = existingProducts.find((p) => p.name.trim().toLowerCase() === it.name.toLowerCase()) || null;
        }
        if (matched) {
          const units = Array.isArray(matched.units) ? matched.units : [];
          let targetUnit = it.unitId ? units.find((u) => u.id === it.unitId) : null;
          if (!targetUnit && it.unitInput) {
            targetUnit = units.find((u) => u.unit.trim().toLowerCase() === it.unitInput.toLowerCase()) || null;
          }
          if (targetUnit && Number(targetUnit.conversion) > 1 && !sb.isWholeNumber(it.qty)) {
            return sendJson(res, 400, {
              error: `Item #${i + 1}: Jumlah untuk satuan gabungan (${targetUnit.unit}) harus bilangan bulat`,
            });
          }
        }
      }

      let maxOrder = existingProducts.reduce((m, p) => Math.max(m, Number(p.sort_order) || 0), 0);
      const batchId = uid('pbatch_');
      const createdAt = new Date().toISOString();
      const insertedRows = [];
      const itemSummaries = [];
      let createdProducts = 0;
      let totalCost = 0;

      for (let i = 0; i < normalizedItems.length; i++) {
        const it = normalizedItems[i];
        let matchedProduct = null;
        if (it.productId) {
          matchedProduct = existingProducts.find((p) => p.id === it.productId) || null;
        }
        if (!matchedProduct && it.name) {
          matchedProduct = existingProducts.find(
            (p) => p.name.trim().toLowerCase() === it.name.toLowerCase()
          ) || null;
        }

        const purchaseId = `${uid('pb_')}_${i + 1}`;
        totalCost += it.cost;

        if (matchedProduct) {
          const units = Array.isArray(matchedProduct.units) ? matchedProduct.units : [];
          let targetUnit = it.unitId ? units.find((u) => u.id === it.unitId) : null;
          if (!targetUnit && it.unitInput) {
            targetUnit = units.find((u) => u.unit.trim().toLowerCase() === it.unitInput.toLowerCase()) || null;
          }
          if (!targetUnit) {
            targetUnit = units.find((u) => u.is_base) || units[0] || {
              id: `pu_${matchedProduct.id}_base`,
              unit: matchedProduct.unit || it.unitInput,
              price: matchedProduct.price,
              conversion: 1,
              is_base: true,
            };
          }

          const conversion = Math.max(1, Number(targetUnit.conversion) || 1);
          const addedBase = sb.roundStock(it.qty * conversion);
          const prevStock = sb.roundStock(matchedProduct.stock);
          const nextStock = sb.roundStock(prevStock + addedBase);

          const prodPatch = { stock: nextStock };
          if (it.hasCategoryInput && it.category !== matchedProduct.category) {
            prodPatch.category = it.category;
          }
          let finalSellPrice = Number(targetUnit.price) || 0;
          if (it.hasPriceInput && it.price !== finalSellPrice) {
            finalSellPrice = it.price;
            await sb.update('product_units', `id=eq.${encodeURIComponent(targetUnit.id)}`, { price: it.price });
            targetUnit.price = it.price;
            if (targetUnit.is_base) {
              prodPatch.price = it.price;
              matchedProduct.price = it.price;
            }
          }

          await sb.update('products', `id=eq.${encodeURIComponent(matchedProduct.id)}`, prodPatch);
          matchedProduct.stock = nextStock;
          if (prodPatch.category) matchedProduct.category = prodPatch.category;

          const row = {
            id: purchaseId,
            batch_id: batchId,
            invoice_no: invoiceNo,
            created_at: createdAt,
            buyer_id: actor.id,
            buyer_name: actor.name,
            buyer_username: actor.username,
            supplier,
            product_id: matchedProduct.id,
            product_name: matchedProduct.name,
            unit_id: targetUnit.id,
            unit: targetUnit.unit || it.unitInput || '',
            category: matchedProduct.category,
            qty: it.qty,
            conversion,
            added_base_stock: addedBase,
            sell_price: finalSellPrice,
            cost: it.cost,
            is_new_product: false,
            note,
          };
          insertedRows.push(row);
          itemSummaries.push(`${matchedProduct.name} +${fmtNum(it.qty)} ${row.unit || 'satuan'}`);
        } else {
          maxOrder += 1;
          const pid = uid('p');
          const baseUnitId = `pu_${pid}_base`;

          await sb.insert('products', [{
            id: pid,
            name: it.name,
            unit: it.unitInput,
            category: it.category,
            price: it.price,
            stock: it.qty,
            sort_order: maxOrder,
          }]);
          await sb.insert('product_units', [{
            id: baseUnitId,
            product_id: pid,
            unit: it.unitInput,
            price: it.price,
            conversion: 1,
            is_base: true,
            sort_order: 0,
          }]);

          const newProd = {
            id: pid,
            name: it.name,
            unit: it.unitInput,
            category: it.category,
            price: it.price,
            stock: it.qty,
            sort_order: maxOrder,
            units: [{
              id: baseUnitId,
              product_id: pid,
              unit: it.unitInput,
              price: it.price,
              conversion: 1,
              is_base: true,
              stock: it.qty,
            }],
          };
          existingProducts.push(newProd);
          createdProducts += 1;

          const row = {
            id: purchaseId,
            batch_id: batchId,
            invoice_no: invoiceNo,
            created_at: createdAt,
            buyer_id: actor.id,
            buyer_name: actor.name,
            buyer_username: actor.username,
            supplier,
            product_id: pid,
            product_name: it.name,
            unit_id: baseUnitId,
            unit: it.unitInput,
            category: it.category,
            qty: it.qty,
            conversion: 1,
            added_base_stock: it.qty,
            sell_price: it.price,
            cost: it.cost,
            is_new_product: true,
            note,
          };
          insertedRows.push(row);
          itemSummaries.push(`${it.name} (baru) +${fmtNum(it.qty)} ${it.unitInput || 'satuan'}`);
        }
      }

      await sb.insert('purchases', insertedRows);

      const meta = getClientMeta(req);
      const fakturTag = invoiceNo ? ` [No. ${invoiceNo}]` : '';
      const previewList = itemSummaries.slice(0, 4).join(', ') +
        (itemSummaries.length > 4 ? `, +${itemSummaries.length - 4} lainnya` : '');
      const logAction = createdProducts === insertedRows.length
        ? 'purchase_new_product'
        : 'purchase_restock';

      await sb.recordActivityLog({
        userId: actor.id,
        username: actor.username,
        name: actor.name,
        category: 'purchase',
        action: logAction,
        summary: `Pembelian${fakturTag} dari "${supplier}" (${insertedRows.length} item): ${previewList} — Total biaya ${rp(totalCost)}`,
        details: {
          batchId,
          invoiceNo,
          supplier,
          itemCount: insertedRows.length,
          createdProducts,
          totalCost,
        },
        ...meta,
      });

      const [purchases, products] = await Promise.all([sb.getPurchases(500), sb.getProducts()]);
      return sendJson(res, 201, {
        batchId,
        invoiceNo,
        count: insertedRows.length,
        createdProducts,
        totalCost,
        purchase: insertedRows[0],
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
