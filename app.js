/* =========================================================
   Kasir Toko Sembako — logika aplikasi frontend
   Semua data & autentikasi dikelola aman melalui /api/* (Vercel + Supabase).
   ========================================================= */
(() => {
  'use strict';

  const LOW_STOCK = 5;
  const ADMIN_MODALS = new Set(['historyModal', 'productsModal', 'usersModal', 'settingsModal']);

  const FALLBACK_SETTINGS = {
    name: 'Toko Sembako',
    address: '',
    phone: '',
    note: '',
  };

  // Warna lembut per kategori: [latar, teks]
  const TINTS = {
    'Pokok': ['#f3ead8', '#8a6a2f'],
    'Bumbu & Minyak': ['#f6e4dc', '#9a4a32'],
    'Minuman': ['#e2ebf2', '#35607f'],
    'Instan & Kaleng': ['#ede5f1', '#6d4a7d'],
    'Rumah Tangga': ['#e3eee7', '#2f6a4c'],
  };
  const EXTRA_TINTS = [['#f1ece0', '#6f6144'], ['#e6ecef', '#3f5966'], ['#f3e6e9', '#87485a'], ['#e9efe1', '#55703a']];

  /* ---------- Helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const num = (n) => Math.round(n).toLocaleString('id-ID');
  const rp = (n) => 'Rp' + num(n);
  const digits = (s) => parseInt(String(s).replace(/\D/g, ''), 10) || 0;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const tint = (cat) => {
    if (TINTS[cat]) return TINTS[cat];
    let h = 0; for (const c of cat) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return EXTRA_TINTS[h % EXTRA_TINTS.length];
  };
  const fullName = (p) => (p.unit ? `${p.name} ${p.unit}` : p.name);
  const fmtDateTime = (iso) => {
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const roleLabel = (role) => (role === 'admin' ? 'Admin' : 'Kasir');

  // Logo gambar: setangkai padi. 'light' = putih (untuk latar hijau), 'ink' = hijau dengan lingkaran (untuk struk)
  function logoSVG(variant = 'ink') {
    const c = variant === 'light' ? '#f5efe2' : '#1f4d3a';
    const grains = [15, 21, 27].map((y) =>
      `<ellipse cx="19.8" cy="${y}" rx="2.5" ry="4.4" transform="rotate(-35 19.8 ${y})"/>` +
      `<ellipse cx="28.2" cy="${y}" rx="2.5" ry="4.4" transform="rotate(35 28.2 ${y})"/>`
    ).join('');
    const padi =
      `<g fill="${c}">${grains}<ellipse cx="24" cy="9" rx="2.4" ry="4.2"/></g>` +
      `<g fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round">` +
      `<path d="M24 12v29"/><path d="M24 40c-3-1-6.5-3.5-8.5-7"/><path d="M24 37c3-1 6-3 8-6.5"/></g>`;
    const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">';
    if (variant === 'light') return `${open}${padi}</svg>`;
    return `${open}<circle cx="24" cy="24" r="22.6" fill="none" stroke="${c}" stroke-width="1.4"/>` +
      `<g transform="translate(24 24) scale(.74) translate(-24 -25)">${padi}</g></svg>`;
  }

  /* ---------- State ---------- */
  let products = [];
  let users = [];
  let historyCache = [];
  let historyCashiers = [];
  let settings = { ...FALLBACK_SETTINGS };
  let currentUser = null;
  const cart = new Map(); // id -> qty
  let activeCat = 'Semua';
  let query = '';
  let lastTx = null;
  let receiptFromHistory = false;
  let paying = false;
  let lastSyncAt = 0;

  // Filter modal produk & riwayat
  let productStockFilter = 'all';
  let productSearchQuery = '';
  let historyPeriod = 'today';
  let historyCashier = 'all';
  let historyQuery = '';

  const el = {
    grid: $('#grid'), chips: $('#chips'), search: $('#search'),
    cartItems: $('#cartItems'), cartCount: $('#cartCount'), total: $('#total'),
    cash: $('#cash'), quickCash: $('#quickCash'), change: $('#change'), changeRow: $('#changeRow'),
    btnPay: $('#btnPay'), receipt: $('#receipt'), toast: $('#toast'),
    lowStockBadge: $('#lowStockBadge'),
  };

  const isAdmin = () => currentUser?.role === 'admin';
  const findProduct = (id) => products.find((p) => p.id === id);
  const findUser = (id) => users.find((u) => u.id === id);
  const cartLines = () => [...cart].map(([id, qty]) => ({ p: findProduct(id), qty })).filter((l) => l.p);
  const cartTotal = () => cartLines().reduce((s, l) => s + l.p.price * l.qty, 0);
  const stockState = (stock) => (stock <= 0 ? 'out' : stock <= LOW_STOCK ? 'low' : 'ok');

  /* ---------- API Client ---------- */
  async function api(url, { method = 'GET', body, skipAuthReset = false } = {}) {
    const init = {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    let res;
    try {
      res = await fetch(url, init);
    } catch {
      throw new Error('Gagal terhubung ke server. Periksa koneksi internet Anda.');
    }

    let data = {};
    try { data = await res.json(); } catch {}

    if (!res.ok) {
      if (res.status === 401 && !skipAuthReset && currentUser) {
        currentUser = null;
        cart.clear();
        el.cash.value = '';
        renderCart();
        closeModals();
        applyAuth();
        toast(data.error || 'Sesi berakhir, silakan masuk kembali.');
      }
      const err = new Error(data.error || `Permintaan gagal (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /* ---------- Header ---------- */
  function renderHeader() {
    $('#storeNameHeader').textContent = settings.name;
    $('#loginStore').textContent = settings.name;
    document.title = `Kasir · ${settings.name}`;
  }

  function updateLowStockBadge() {
    const lowCount = products.filter((p) => p.stock <= LOW_STOCK).length;
    const hasOut = products.some((p) => p.stock <= 0);
    if (!lowCount) {
      el.lowStockBadge.hidden = true;
      el.lowStockBadge.textContent = '';
      el.lowStockBadge.classList.remove('danger');
      return;
    }
    el.lowStockBadge.hidden = false;
    el.lowStockBadge.textContent = String(lowCount);
    el.lowStockBadge.classList.toggle('danger', hasOut);
  }

  function clearAdminViews() {
    users = [];
    historyCache = [];
    historyCashiers = [];
    $('#userList').innerHTML = '';
    $('#historyList').innerHTML = '';
    $('#historyStats').innerHTML = '';
    $('#plist').innerHTML = '';
    $('#addUserForm').reset();
  }

  /* ---------- Auth & Bootstrap ---------- */
  function applyAuth() {
    document.body.classList.toggle('locked', !currentUser);
    document.body.classList.toggle('role-admin', currentUser?.role === 'admin');
    document.body.classList.toggle('role-kasir', currentUser?.role === 'kasir');
    if (currentUser) {
      $('#userRole').textContent = roleLabel(currentUser.role);
      $('#userName').textContent = currentUser.name;
      $('#userAvatar').textContent = initials(currentUser.name || currentUser.username).slice(0, 1) || 'U';
      if (!isAdmin()) { closeModals(); clearAdminViews(); }
      updateLowStockBadge();
      if (!document.querySelector('.modal.open')) el.search.focus();
    } else {
      products = [];
      clearAdminViews();
      renderChips();
      renderGrid();
      renderCart();
      const f = $('#loginForm');
      f.reset();
      f.elements.username.focus();
    }
  }

  function applyProducts(list) {
    products = Array.isArray(list) ? list : [];
    lastSyncAt = Date.now();
    syncCartWithStock();
    renderChips();
    renderGrid();
    renderCart();
    updateLowStockBadge();
  }

  async function refreshProductsSilent() {
    if (!currentUser || Date.now() - lastSyncAt < 15000) return;
    try {
      const data = await api('/api/products');
      applyProducts(data.products);
    } catch {
      // Abaikan kegagalan sinkronisasi latar belakang
    }
  }

  async function bootstrap() {
    try {
      const data = await api('/api/auth', { skipAuthReset: true });
      if (data.settings) settings = { ...FALLBACK_SETTINGS, ...data.settings };
      renderHeader();
      if (data.setupWarning) {
        $('#loginError').textContent = data.setupWarning;
      }
      if (data.user) {
        currentUser = data.user;
        applyProducts(data.products || []);
      }
    } catch (err) {
      renderHeader();
      $('#loginError').textContent = err.message;
    }
    applyAuth();
  }

  async function logout() {
    if (cart.size && !confirm('Pesanan yang belum dibayar akan dihapus. Tetap keluar?')) return;
    try {
      await api('/api/auth', { method: 'POST', body: { action: 'logout' }, skipAuthReset: true });
    } catch {}
    currentUser = null;
    cart.clear();
    el.cash.value = '';
    $('#loginError').textContent = '';
    closeModals();
    applyAuth();
  }

  function tickClock() {
    const d = new Date();
    const date = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#clock').textContent = `${date} · ${pad(d.getHours())}.${pad(d.getMinutes())}`;
  }

  /* ---------- Catalog ---------- */
  function categories() {
    return ['Semua', ...new Set(products.map((p) => p.category))];
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    return products.filter((p) =>
      (activeCat === 'Semua' || p.category === activeCat) &&
      (!q || fullName(p).toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    );
  }

  function renderChips() {
    const cats = categories();
    if (!cats.includes(activeCat)) activeCat = 'Semua';
    el.chips.innerHTML = cats.map((c) =>
      `<button class="chip${c === activeCat ? ' active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');
  }

  function renderGrid() {
    const list = filtered();
    if (!list.length) {
      el.grid.innerHTML = `<div class="empty">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        Barang tidak ditemukan</div>`;
      return;
    }
    el.grid.innerHTML = list.map((p, i) => {
      const [bg, fg] = tint(p.category);
      const qty = cart.get(p.id);
      const st = stockState(p.stock);
      const stockText = st === 'out' ? 'Habis' : st === 'low' ? `Sisa ${p.stock}` : `Stok ${p.stock}`;
      return `<button class="card${qty ? ' in-cart' : ''}${st === 'out' ? ' out-of-stock' : ''}" data-id="${esc(p.id)}" style="animation-delay:${Math.min(i, 16) * 18}ms">
        ${qty ? `<span class="badge">${qty}</span>` : ''}
        <span class="mono" style="background:${bg};color:${fg}">${esc(initials(p.name))}</span>
        <span><span class="name">${esc(p.name)}</span><span class="unit">${esc(p.unit || '—')}</span></span>
        <span class="card-foot">
          <span class="price">${rp(p.price)}</span>
          <span class="stock${st !== 'ok' ? ' ' + st : ''}">${stockText}</span>
        </span>
      </button>`;
    }).join('');
  }

  function updateCardBadges() {
    el.grid.querySelectorAll('.card').forEach((card) => {
      const qty = cart.get(card.dataset.id);
      card.classList.toggle('in-cart', !!qty);
      let badge = card.querySelector('.badge');
      if (qty) {
        if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; card.prepend(badge); }
        badge.textContent = qty;
      } else if (badge) badge.remove();
    });
  }

  /* ---------- Cart & Stock Enforcement ---------- */
  function syncCartWithStock() {
    let changed = false;
    for (const [id, qty] of [...cart]) {
      const p = findProduct(id);
      if (!p || p.stock <= 0) {
        cart.delete(id);
        changed = true;
      } else if (qty > p.stock) {
        cart.set(id, p.stock);
        changed = true;
      }
    }
    return changed;
  }

  function addToCart(id, n = 1) {
    const p = findProduct(id);
    if (!p) return false;
    const cur = cart.get(id) || 0;
    const next = cur + n;
    if (n > 0) {
      if (p.stock <= 0) {
        toast(`Stok ${p.name} habis`);
        return false;
      }
      if (next > p.stock) {
        if (cur < p.stock) { cart.set(id, p.stock); renderCart(); }
        toast(`Stok ${p.name} tersisa ${p.stock}`);
        return false;
      }
    }
    if (next <= 0) cart.delete(id);
    else cart.set(id, Math.min(next, 9999));
    renderCart();
    return true;
  }

  function setQty(id, qty) {
    const p = findProduct(id);
    if (!p || qty <= 0) {
      cart.delete(id);
    } else if (p.stock <= 0) {
      cart.delete(id);
      toast(`Stok ${p.name} habis`);
    } else if (qty > p.stock) {
      cart.set(id, p.stock);
      toast(`Stok ${p.name} tersisa ${p.stock}`);
    } else {
      cart.set(id, Math.min(qty, 9999));
    }
    renderCart();
  }

  function renderCart() {
    const lines = cartLines();
    const totalQty = lines.reduce((s, l) => s + l.qty, 0);
    el.cartCount.textContent = lines.length ? `${lines.length} jenis · ${totalQty} item` : 'Belum ada barang';

    if (!lines.length) {
      el.cartItems.innerHTML = `<div class="empty">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>
        Pilih barang di katalog<br/>untuk mulai transaksi</div>`;
    } else {
      el.cartItems.innerHTML = lines.map(({ p, qty }) => `
        <div class="item" data-id="${esc(p.id)}">
          <div>
            <div class="item-name">${esc(p.name)}</div>
            <div class="item-sub">${p.unit ? esc(p.unit) + ' · ' : ''}${rp(p.price)} · Stok ${p.stock}</div>
          </div>
          <div class="item-total">${rp(p.price * qty)}</div>
          <div class="stepper">
            <button data-act="dec" aria-label="Kurangi">−</button>
            <input data-act="qty" value="${qty}" inputmode="numeric" aria-label="Jumlah" />
            <button data-act="inc" aria-label="Tambah"${qty >= p.stock ? ' disabled' : ''}>+</button>
          </div>
          <button class="remove" data-act="remove">Hapus</button>
        </div>`).join('');
    }
    updateCardBadges();
    renderTotals();
  }

  function renderTotals() {
    const total = cartTotal();
    el.total.textContent = rp(total);

    const cash = digits(el.cash.value);
    const diff = cash - total;
    if (cash && diff < 0) {
      el.changeRow.classList.add('short');
      el.changeRow.firstElementChild.textContent = 'Kurang';
      el.change.textContent = rp(-diff);
    } else {
      el.changeRow.classList.remove('short');
      el.changeRow.firstElementChild.textContent = 'Kembalian';
      el.change.textContent = rp(Math.max(diff, 0));
    }
    el.btnPay.disabled = paying || !(total > 0 && cash >= total);
    renderQuickCash(total);
  }

  function renderQuickCash(total) {
    if (!total) { el.quickCash.innerHTML = ''; return; }
    const opts = [{ label: 'Uang Pas', v: total }];
    for (const d of [10000, 20000, 50000, 100000]) {
      const v = Math.ceil(total / d) * d;
      if (v > total && !opts.some((o) => o.v === v)) opts.push({ label: rp(v), v });
    }
    el.quickCash.innerHTML = opts.slice(0, 4).map((o) => `<button data-v="${o.v}">${o.label}</button>`).join('');
  }

  /* ---------- Checkout & Receipt ---------- */
  async function checkout() {
    if (paying) return;
    const lines = cartLines();
    const total = cartTotal();
    const cash = digits(el.cash.value);
    if (!lines.length || cash < total) return;

    paying = true;
    const origHtml = el.btnPay.innerHTML;
    el.btnPay.disabled = true;
    el.btnPay.textContent = 'Memproses…';

    try {
      const data = await api('/api/checkout', {
        method: 'POST',
        body: {
          cash,
          items: lines.map(({ p, qty }) => ({ id: p.id, qty })),
        },
      });
      cart.clear();
      el.cash.value = '';
      applyProducts(data.products);
      openReceipt(data.transaction, false);
    } catch (err) {
      toast(err.message);
      if (err.status === 409) {
        try {
          const fresh = await api('/api/products');
          applyProducts(fresh.products);
        } catch {}
      }
    } finally {
      paying = false;
      el.btnPay.innerHTML = origHtml;
      renderTotals();
    }
  }

  function openReceipt(tx, fromHistory = false) {
    if (fromHistory && !isAdmin()) return;
    lastTx = tx;
    receiptFromHistory = fromHistory;
    $('#btnNew').hidden = fromHistory;
    renderReceipt(tx);
    openModal('receiptModal');
    fitPaper();
  }

  function renderReceipt(tx) {
    const when = fmtDateTime(tx.date);
    const qtyTotal = tx.items.reduce((s, i) => s + i.qty, 0);
    const contact = [settings.address, settings.phone && `Telp. ${settings.phone}`].filter(Boolean);

    el.receipt.innerHTML = `
      <header class="r-top">
        <div class="r-brand">
          <div class="r-logo">${logoSVG('ink')}</div>
          <div>
            <h3>${esc(settings.name)}</h3>
            ${contact.map((c) => `<p>${esc(c)}</p>`).join('')}
          </div>
        </div>
        <div class="r-doc">
          <div class="r-title">Struk Pembayaran${tx.voided ? '<span class="r-void">Dibatalkan</span>' : ''}</div>
          <dl class="r-meta">
            <dt>No.</dt><dd>${esc(tx.no)}</dd>
            <dt>Tanggal</dt><dd>${when}</dd>
            ${tx.cashier ? `<dt>Kasir</dt><dd>${esc(tx.cashier)}</dd>` : ''}
          </dl>
        </div>
      </header>

      <table class="r-table">
        <thead><tr><th>Nama Barang</th><th>Jumlah</th><th>Harga</th><th>Total</th></tr></thead>
        <tbody>
          ${tx.items.map((i) => `<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>${rp(i.price)}</td><td>${rp(i.total)}</td></tr>`).join('')}
        </tbody>
      </table>

      <footer class="r-bottom">
        <div class="r-note">
          <div class="thanks">Terima kasih atas kunjungan Anda</div>
          ${settings.note ? `<div>${esc(settings.note).replace(/\n/g, '<br/>')}</div>` : ''}
        </div>
        <div class="r-sum">
          <div><span>Jumlah item</span><span>${qtyTotal}</span></div>
          <div class="grand"><span>Total</span><span>${rp(tx.total)}</span></div>
          <div><span>Tunai</span><span>${rp(tx.cash)}</span></div>
          <div><span>Kembalian</span><span>${rp(tx.change)}</span></div>
        </div>
      </footer>`;
  }

  // Skala pratinjau kertas agar muat di layar (ukuran asli 9.5 in = 912 px)
  function fitPaper() {
    const paper = $('#paper');
    if (!paper || !$('#receiptModal').classList.contains('open')) return;
    paper.style.zoom = '';
    const w = paper.offsetWidth;
    const avail = window.innerWidth - 48 - 8 - 8;
    if (w > avail) paper.style.zoom = (avail / w).toFixed(3);
  }

  /* ---------- Unduh PNG ---------- */
  const loadImage = (src) => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

  async function receiptCanvas(tx, S = 2.5) {
    const SANS = '"Plus Jakarta Sans", system-ui, "Segoe UI", sans-serif';
    const SERIF = 'Fraunces, Georgia, serif';
    const F = {
      name: `600 21px ${SERIF}`, contact: `400 11.5px ${SANS}`,
      title: `700 10.5px ${SANS}`, voidTag: `700 9px ${SANS}`, dt: `400 11.5px ${SANS}`, dd: `600 11.5px ${SANS}`,
      th: `700 10px ${SANS}`, td: `400 12.5px ${SANS}`, tdb: `700 12.5px ${SANS}`,
      thanks: `italic 500 16px ${SERIF}`, note: `400 11px ${SANS}`,
      sum: `400 12px ${SANS}`, grandL: `700 11.5px ${SANS}`, grandR: `600 20px ${SERIF}`,
    };
    if (document.fonts) await Promise.all(Object.values(F).map((f) => document.fonts.load(f).catch(() => {})));

    const INK = '#1c1f1d', MUTED = '#5b615d', SOFT = '#6b716d', RULE = '#cfcac0', DOT = '#d9d4ca', DANGER = '#b4533c';
    const W = 816, MIN_H = 528, PX = 38.4, PT = 30.72, PB = 28.8;
    const x0 = PX, x1 = W - PX;
    const LH = (fs) => fs * 1.45;

    const m = document.createElement('canvas').getContext('2d');
    const tw = (font, t) => { m.font = font; return m.measureText(t).width; };
    const wrap = (font, text, maxW) => {
      const out = []; let cur = '';
      for (const w of String(text).split(' ')) {
        const t = cur ? `${cur} ${w}` : w;
        if (cur && tw(font, t) > maxW) { out.push(cur); cur = w; } else cur = t;
      }
      out.push(cur);
      return out;
    };
    const trackedW = (ctx, t, sp) => [...t].reduce((s, ch) => s + ctx.measureText(ch).width + sp, 0);
    const drawTracked = (ctx, t, x, y, sp, align = 'left') => {
      const w = trackedW(ctx, t, sp);
      let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
      ctx.textAlign = 'left';
      for (const ch of t) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + sp; }
    };

    const when = fmtDateTime(tx.date);
    const contact = [settings.address, settings.phone && `Telp. ${settings.phone}`].filter(Boolean);
    const meta = [['No.', tx.no], ['Tanggal', when], ...(tx.cashier ? [['Kasir', tx.cashier]] : [])];

    const nameLH = 21 * 1.15;
    const brandH = nameLH + 3 + contact.length * LH(11.5);
    const titleH = LH(10.5), metaH = LH(11.5);
    const docH = titleH + 6 + meta.length * metaH + (meta.length - 1);
    const headH = Math.max(50, brandH, docH);

    const C4 = 140, C3 = 130, C2 = 90;
    const nameMax = x1 - x0 - C4 - C3 - C2 - 12;
    const tdLH = LH(12.5);
    const rows = tx.items.map((i) => ({ i, lines: wrap(F.td, i.name, nameMax) }));
    const thH = 6 + LH(10) + 7;
    const rowsH = rows.reduce((s, r) => s + 12 + r.lines.length * tdLH, 0);

    const noteW = (x1 - x0) * 0.55;
    const noteLines = settings.note ? settings.note.split('\n').flatMap((l) => wrap(F.note, l, noteW)) : [];
    const noteH = LH(16) + 3 + noteLines.length * LH(11);
    const sumRowH = LH(12), grandInner = LH(20);
    const grandH = 1 + 6 + grandInner + 6 + 1;
    const sumH = sumRowH + 2 + 4 + grandH + 4 + 2 + sumRowH + 2 + sumRowH;
    const bottomContentH = Math.max(noteH, sumH);
    const bottomH = 1.5 + 12 + bottomContentH;

    const tableTop = PT + headH + 14 + 1.5 + 8;
    const tableEnd = tableTop + thH + 1 + rowsH;
    const bottomTop = Math.max(tableEnd, MIN_H - PB - bottomH);
    const H = Math.ceil(bottomTop + bottomH + PB);

    const cv = document.createElement('canvas');
    cv.width = Math.round(W * S);
    cv.height = Math.round(H * S);
    const c = cv.getContext('2d');
    c.scale(S, S);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.textBaseline = 'middle';
    const text = (t, x, y, font, color, align = 'left') => {
      c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(t, x, y);
    };
    const rule = (xa, y, xb, color, w = 1, dash) => {
      c.save(); c.strokeStyle = color; c.lineWidth = w;
      if (dash) c.setLineDash(dash);
      c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.stroke(); c.restore();
    };

    const svg = logoSVG('ink').replace('width="48" height="48"', `width="${50 * S}" height="${50 * S}"`);
    const logo = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    c.drawImage(logo, x0, PT + (headH - 50) / 2, 50, 50);

    const bx = x0 + 50 + 14;
    let by = PT + (headH - brandH) / 2;
    text(settings.name, bx, by + nameLH / 2, F.name, INK);
    by += nameLH + 3;
    for (const t of contact) { text(t, bx, by + LH(11.5) / 2, F.contact, MUTED); by += LH(11.5); }

    let dy = PT + (headH - docH) / 2;
    const titleY = dy + titleH / 2;
    let titleRight = x1;
    if (tx.voided) {
      c.font = F.voidTag;
      const vw = trackedW(c, 'DIBATALKAN', 9 * 0.16) + 12;
      const vh = 16;
      const vx = x1 - vw;
      c.save();
      c.strokeStyle = DANGER;
      c.lineWidth = 1.5;
      c.strokeRect(vx, titleY - vh / 2, vw, vh);
      c.fillStyle = DANGER;
      drawTracked(c, 'DIBATALKAN', vx + vw / 2, titleY + 0.5, 9 * 0.16, 'center');
      c.restore();
      titleRight = vx - 8;
    }
    c.font = F.title; c.fillStyle = INK;
    drawTracked(c, 'STRUK PEMBAYARAN', titleRight, titleY, 10.5 * 0.22, 'right');
    dy += titleH + 6;
    const ddW = Math.max(...meta.map(([, v]) => tw(F.dd, v)));
    const dtW = Math.max(...meta.map(([k]) => tw(F.dt, k)));
    const dtX = x1 - ddW - 16 - dtW;
    for (const [k, v] of meta) {
      text(k, dtX, dy + metaH / 2, F.dt, SOFT);
      text(v, x1, dy + metaH / 2, F.dd, INK, 'right');
      dy += metaH + 1;
    }
    rule(x0, PT + headH + 14 + 0.75, x1, INK, 1.5);

    const cx2 = x1 - C4 - C3 - C2 / 2, cx3 = x1 - C4, cx4 = x1;
    let ty = tableTop;
    const thY = ty + 6 + LH(10) / 2;
    c.font = F.th; c.fillStyle = MUTED;
    drawTracked(c, 'NAMA BARANG', x0, thY, 1.2, 'left');
    drawTracked(c, 'JUMLAH', cx2, thY, 1.2, 'center');
    drawTracked(c, 'HARGA', cx3, thY, 1.2, 'right');
    drawTracked(c, 'TOTAL', cx4, thY, 1.2, 'right');
    ty += thH;
    rule(x0, ty + 0.5, x1, RULE, 1);
    ty += 1;
    rows.forEach((r, idx) => {
      const y = ty + 6 + tdLH / 2;
      r.lines.forEach((l, li) => text(l, x0, y + li * tdLH, F.td, INK));
      text(String(r.i.qty), cx2, y, F.td, INK, 'center');
      text(rp(r.i.price), cx3, y, F.td, INK, 'right');
      text(rp(r.i.total), cx4, y, F.tdb, INK, 'right');
      ty += 12 + r.lines.length * tdLH;
      if (idx < rows.length - 1) rule(x0, ty - 0.5, x1, DOT, 1, [1, 2]);
    });

    rule(x0, bottomTop + 0.75, x1, INK, 1.5);
    const bcBottom = bottomTop + 1.5 + 12 + bottomContentH;

    let ny = bcBottom - noteH;
    text('Terima kasih atas kunjungan Anda', x0, ny + LH(16) / 2, F.thanks, INK);
    ny += LH(16) + 3;
    for (const l of noteLines) { text(l, x0, ny + LH(11) / 2, F.note, MUTED); ny += LH(11); }

    const sx = x1 - 270;
    let sy = bcBottom - sumH;
    const sumRow = (k, v) => {
      text(k, sx, sy + sumRowH / 2, F.sum, SOFT);
      text(v, x1, sy + sumRowH / 2, F.sum, INK, 'right');
      sy += sumRowH;
    };
    sumRow('Jumlah item', String(tx.items.reduce((s, i) => s + i.qty, 0)));
    sy += 2 + 4;
    rule(sx, sy + 0.5, x1, RULE, 1);
    const base = sy + 1 + 6 + grandInner / 2 + 7;
    c.textBaseline = 'alphabetic';
    c.font = F.grandL; c.fillStyle = INK;
    drawTracked(c, 'TOTAL', sx, base, 11.5 * 0.14, 'left');
    text(rp(tx.total), x1, base, F.grandR, INK, 'right');
    c.textBaseline = 'middle';
    sy += grandH;
    rule(sx, sy - 0.5, x1, RULE, 1);
    sy += 4 + 2;
    sumRow('Tunai', rp(tx.cash));
    sy += 2;
    sumRow('Kembalian', rp(tx.change));

    return cv;
  }

  async function downloadPNG() {
    if (!lastTx) return;
    const btn = $('#btnPng');
    btn.disabled = true;
    try {
      const canvas = await receiptCanvas(lastTx);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Struk-${lastTx.no}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast('Struk PNG diunduh');
    } catch (err) {
      console.error(err);
      toast('Gagal membuat PNG');
    } finally {
      btn.disabled = false;
    }
  }

  function newTransaction() {
    receiptFromHistory = false;
    cart.clear();
    el.cash.value = '';
    renderCart();
    closeModals();
    el.search.focus();
  }

  /* ---------- Transaction History (khusus admin) ---------- */
  function filteredHistory() {
    if (!isAdmin()) return [];
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const q = historyQuery.trim().toLowerCase();

    return historyCache.filter((tx) => {
      if (historyCashier !== 'all') {
        const key = (tx.cashier || '').toLowerCase();
        if (key !== historyCashier.toLowerCase()) return false;
      }
      if (historyPeriod !== 'all') {
        const t = new Date(tx.date).getTime();
        if (historyPeriod === 'today' && t < startToday) return false;
        if (historyPeriod === '7d' && t < startToday - 6 * 86400000) return false;
        if (historyPeriod === '30d' && t < startToday - 29 * 86400000) return false;
      }
      if (q) {
        const hay = `${tx.no} ${tx.cashier || ''} ${(tx.items || []).map((i) => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderHistoryFilters() {
    $('#historyPeriod').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.period === historyPeriod);
    });
    const sel = $('#historyCashier');
    sel.hidden = false;
    if (historyCashier !== 'all' && !historyCashiers.some((n) => n.toLowerCase() === historyCashier.toLowerCase())) {
      historyCashier = 'all';
    }
    sel.innerHTML = `<option value="all">Semua Kasir</option>` +
      historyCashiers.map((n) => `<option value="${esc(n)}"${n.toLowerCase() === historyCashier.toLowerCase() ? ' selected' : ''}>${esc(n)}</option>`).join('');
    $('#historySubtitle').textContent = 'Pantau omzet, cetak ulang struk, atau batalkan transaksi.';
  }

  function renderHistory() {
    if (!isAdmin()) return;
    renderHistoryFilters();
    const list = filteredHistory();
    const valid = list.filter((tx) => !tx.voided);
    const voidCount = list.length - valid.length;
    const revenue = valid.reduce((s, tx) => s + tx.total, 0);
    const itemsSold = valid.reduce((s, tx) => s + (tx.items || []).reduce((a, i) => a + i.qty, 0), 0);
    const avg = valid.length ? revenue / valid.length : 0;

    $('#historyStats').innerHTML = `
      <div class="stat">
        <div class="stat-label">Transaksi</div>
        <div class="stat-value">${num(valid.length)}</div>
        <div class="stat-sub">${voidCount ? `${voidCount} dibatalkan` : 'Periode terpilih'}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Total Pendapatan</div>
        <div class="stat-value">${rp(revenue)}</div>
        <div class="stat-sub">${valid.length ? `Rata-rata ${rp(avg)}` : 'Belum ada transaksi'}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Item Terjual</div>
        <div class="stat-value">${num(itemsSold)}</div>
        <div class="stat-sub">Dari ${num(valid.length)} struk</div>
      </div>`;

    const container = $('#historyList');
    if (!list.length) {
      container.innerHTML = `<div class="empty">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
        Belum ada riwayat transaksi untuk filter ini</div>`;
      return;
    }

    container.innerHTML = list.map((tx) => {
      const qtyTotal = (tx.items || []).reduce((s, i) => s + i.qty, 0);
      const preview = (tx.items || []).slice(0, 3).map((i) => `${i.name} ×${i.qty}`).join(', ');
      const extra = (tx.items || []).length > 3 ? `, +${tx.items.length - 3} lainnya` : '';
      return `
        <div class="hrow${tx.voided ? ' voided' : ''}" data-no="${esc(tx.no)}">
          <div>
            <div class="hrow-top">
              <span class="hrow-no">${esc(tx.no)}</span>
              ${tx.voided ? '<span class="pill void">Dibatalkan</span>' : ''}
              <span class="hrow-meta">${fmtDateTime(tx.date)}${tx.cashier ? ` · Kasir: ${esc(tx.cashier)}` : ''}</span>
            </div>
            <div class="hrow-items">${qtyTotal} item · ${esc(preview)}${esc(extra)}</div>
          </div>
          <div class="hrow-right">
            <div class="hrow-total">${rp(tx.total)}</div>
            <div class="hrow-actions">
              <button class="btn ghost sm" data-hact="view">Struk</button>
              ${!tx.voided ? '<button class="btn danger-ghost sm" data-hact="void">Batalkan</button>' : ''}
            </div>
          </div>
        </div>`;
    }).join('');
  }

  async function loadAndRenderHistory() {
    if (!isAdmin()) return;
    $('#historyList').innerHTML = `<div class="empty">Memuat riwayat transaksi…</div>`;
    try {
      const data = await api('/api/history');
      historyCache = data.history || [];
      historyCashiers = data.cashiers || [];
      renderHistory();
    } catch (err) {
      $('#historyList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  async function voidTransaction(no) {
    if (!isAdmin()) return;
    const tx = historyCache.find((x) => x.no === no);
    if (!tx || tx.voided) return;
    if (!confirm(`Batalkan transaksi ${tx.no}? Stok barang akan dikembalikan.`)) return;

    try {
      const data = await api('/api/history', { method: 'POST', body: { action: 'void', no } });
      historyCache = data.history || historyCache;
      if (data.products) applyProducts(data.products);
      renderHistory();
      toast(`Transaksi ${tx.no} dibatalkan & stok dikembalikan`);
    } catch (err) {
      toast(err.message);
    }
  }

  function exportHistoryCSV() {
    if (!isAdmin()) return;
    const list = filteredHistory();
    if (!list.length) return toast('Tidak ada data untuk diekspor');

    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['No. Struk', 'Tanggal', 'Kasir', 'Status', 'Jumlah Item', 'Daftar Barang', 'Total', 'Tunai', 'Kembalian'];
    const rows = list.map((tx) => {
      const qtyTotal = (tx.items || []).reduce((s, i) => s + i.qty, 0);
      const itemsText = (tx.items || []).map((i) => `${i.name.replace(/\u00a0/g, ' ')} (${i.qty}x ${i.price})`).join('; ');
      return [
        tx.no, fmtDateTime(tx.date), tx.cashier || '',
        tx.voided ? 'Dibatalkan' : 'Selesai', qtyTotal, itemsText,
        tx.total, tx.cash, tx.change,
      ].map(csvCell).join(',');
    });

    const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `Riwayat-Transaksi-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast('Riwayat CSV diunduh');
  }

  /* ---------- Products & Stock Manager (khusus admin) ---------- */
  function renderProductFilterCounts() {
    const lowCount = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK).length;
    const outCount = products.filter((p) => p.stock <= 0).length;
    const map = {
      all: `Semua (${products.length})`,
      low: `Stok Menipis (${lowCount})`,
      out: `Habis (${outCount})`,
    };
    $('#productStockFilter').querySelectorAll('.chip').forEach((c) => {
      c.textContent = map[c.dataset.sf];
      c.classList.toggle('active', c.dataset.sf === productStockFilter);
    });
  }

  function renderProductList() {
    if (!isAdmin()) return;
    renderProductFilterCounts();
    $('#catList').innerHTML = [...new Set(products.map((p) => p.category))].map((c) => `<option value="${esc(c)}">`).join('');

    const q = productSearchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (productStockFilter === 'low' && !(p.stock > 0 && p.stock <= LOW_STOCK)) return false;
      if (productStockFilter === 'out' && p.stock > 0) return false;
      if (q && !fullName(p).toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!list.length) {
      $('#plist').innerHTML = `<div class="empty">Tidak ada produk yang cocok dengan filter ini.</div>`;
      return;
    }

    $('#plist').innerHTML = `
      <div class="prow head"><span>Nama barang</span><span>Satuan</span><span>Kategori</span><span>Harga</span><span>Stok</span><span></span></div>
      ${list.map((p) => {
        const st = stockState(p.stock);
        return `
        <div class="prow" data-id="${esc(p.id)}">
          <input data-f="name" value="${esc(p.name)}" aria-label="Nama barang" />
          <input data-f="unit" value="${esc(p.unit)}" aria-label="Satuan" />
          <input data-f="category" list="catList" value="${esc(p.category)}" aria-label="Kategori" />
          <input data-f="price" inputmode="numeric" value="${num(p.price)}" aria-label="Harga" />
          <div class="stock-cell${st !== 'ok' ? ' ' + st : ''}">
            <input data-f="stock" inputmode="numeric" value="${p.stock}" aria-label="Stok" />
            <button type="button" class="restock" data-pact="restock" title="Tambah stok (restok)" aria-label="Tambah stok">+</button>
          </div>
          <button type="button" class="del" title="Hapus" aria-label="Hapus">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
          </button>
        </div>`;
      }).join('')}`;
  }

  /* ---------- Users Manager (khusus admin) ---------- */
  async function loadAndRenderUsers() {
    if (!isAdmin()) return;
    $('#userList').innerHTML = `<div class="empty">Memuat daftar pengguna…</div>`;
    try {
      const data = await api('/api/users');
      users = data.users || [];
      renderUserList();
    } catch (err) {
      $('#userList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  async function changeUserPassword(u, input) {
    if (!isAdmin() || !u || !input) return;
    const pw = input.value;
    if (!pw) return;
    if (pw.length < 4) {
      toast('Kata sandi minimal 4 karakter');
      input.focus();
      return;
    }
    const saveBtn = input.closest('.pw-cell')?.querySelector('[data-uact="save-pw"]');
    if (saveBtn) saveBtn.disabled = true;
    try {
      const data = await api('/api/users', { method: 'PATCH', body: { id: u.id, password: pw } });
      users = data.users || users;
      input.value = '';
      toast(`Kata sandi ${u.name} berhasil diubah`);
    } catch (err) {
      if (saveBtn) saveBtn.disabled = !input.value;
      toast(err.message);
    }
  }

  function renderUserList() {
    if (!isAdmin()) return;
    const adminCount = users.filter((u) => u.role === 'admin').length;
    $('#userList').innerHTML = `
      <div class="urow head"><span>Nama lengkap</span><span>Nama pengguna</span><span>Peran</span><span>Ubah kata sandi</span><span></span></div>
      ${users.map((u) => {
        const isSelf = currentUser && u.id === currentUser.id;
        const soleAdmin = u.role === 'admin' && adminCount <= 1;
        return `
        <div class="urow" data-uid="${esc(u.id)}">
          <div class="urow-name">
            <input data-uf="name" value="${esc(u.name)}" aria-label="Nama lengkap" />
            ${isSelf ? '<span class="pill self">Anda</span>' : ''}
          </div>
          <input data-uf="username" value="${esc(u.username)}" aria-label="Nama pengguna" />
          <select data-uf="role" aria-label="Peran"${soleAdmin ? ' disabled title="Harus ada minimal satu Admin"' : ''}>
            <option value="kasir"${u.role === 'kasir' ? ' selected' : ''}>Kasir</option>
            <option value="admin"${u.role === 'admin' ? ' selected' : ''}>Admin</option>
          </select>
          <div class="pw-cell">
            <input data-uf="password" type="password" placeholder="Sandi baru (min. 4)" autocomplete="new-password" aria-label="Kata sandi baru" />
            <button type="button" class="pw-save" data-uact="save-pw" title="Simpan kata sandi baru" disabled>Ubah</button>
          </div>
          <button type="button" class="del" title="${isSelf ? 'Tidak dapat menghapus akun sendiri' : 'Hapus pengguna'}" aria-label="Hapus pengguna"${isSelf || soleAdmin ? ' disabled' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
          </button>
        </div>`;
      }).join('')}`;
  }

  /* ---------- Settings (khusus admin) ---------- */
  function fillSettingsForm() {
    if (!isAdmin()) return;
    const f = $('#settingsForm');
    for (const k of Object.keys(FALLBACK_SETTINGS)) f.elements[k].value = settings[k] ?? '';
  }

  /* ---------- Modals & toast ---------- */
  function openModal(id) {
    if (ADMIN_MODALS.has(id) && !isAdmin()) return;
    document.querySelectorAll('.modal.open').forEach((m) => {
      if (m.id !== id) {
        m.classList.remove('open');
        m.setAttribute('aria-hidden', 'true');
      }
    });
    const m = document.getElementById(id);
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeModals() {
    const receiptWasOpen = $('#receiptModal').classList.contains('open');
    const returnToHistory = receiptWasOpen && receiptFromHistory;
    receiptFromHistory = false;
    document.querySelectorAll('.modal.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
    if (returnToHistory && isAdmin()) {
      renderHistory();
      openModal('historyModal');
    }
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  /* ---------- Events ---------- */
  el.chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    activeCat = b.dataset.cat; renderChips(); renderGrid();
  });
  el.grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card'); if (!card) return;
    addToCart(card.dataset.id);
  });
  el.search.addEventListener('input', () => { query = el.search.value; renderGrid(); });
  el.search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const list = filtered();
      const target = list.find((p) => p.stock > 0) || list[0];
      if (target && addToCart(target.id)) {
        toast(`${fullName(target)} ditambahkan`);
        el.search.select();
      }
    }
  });

  el.cartItems.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const id = b.closest('.item').dataset.id;
    if (b.dataset.act === 'inc') addToCart(id, 1);
    if (b.dataset.act === 'dec') addToCart(id, -1);
    if (b.dataset.act === 'remove') setQty(id, 0);
  });
  el.cartItems.addEventListener('change', (e) => {
    if (e.target.dataset.act !== 'qty') return;
    setQty(e.target.closest('.item').dataset.id, digits(e.target.value));
  });
  el.cartItems.addEventListener('keydown', (e) => {
    if (e.target.dataset.act === 'qty' && e.key === 'Enter') e.target.blur();
  });

  $('#btnClear').addEventListener('click', () => {
    if (!cart.size) return;
    cart.clear(); el.cash.value = ''; renderCart(); toast('Pesanan dikosongkan');
  });

  el.cash.addEventListener('input', () => {
    const v = digits(el.cash.value);
    el.cash.value = v ? num(v) : '';
    renderTotals();
  });
  el.cash.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !el.btnPay.disabled) checkout(); });
  el.quickCash.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    el.cash.value = num(+b.dataset.v); renderTotals();
  });

  el.btnPay.addEventListener('click', checkout);
  $('#btnPrint').addEventListener('click', () => window.print());
  $('#btnPng').addEventListener('click', downloadPNG);
  $('#btnNew').addEventListener('click', newTransaction);
  window.addEventListener('resize', fitPaper);
  window.addEventListener('focus', () => {
    if (!document.querySelector('.modal.open')) refreshProductsSilent();
  });

  // Login / logout
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = form.elements;
    const submitBtn = form.querySelector('button[type="submit"]');
    $('#loginError').textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memeriksa…';
    try {
      const data = await api('/api/auth', {
        method: 'POST',
        body: { username: f.username.value, password: f.password.value },
        skipAuthReset: true,
      });
      currentUser = data.user;
      if (data.settings) { settings = { ...FALLBACK_SETTINGS, ...data.settings }; renderHeader(); }
      applyProducts(data.products || []);
      applyAuth();
      toast(`Selamat bekerja, ${currentUser.name}`);
    } catch (err) {
      $('#loginError').textContent = err.message;
      f.password.value = '';
      f.password.focus();
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Masuk';
    }
  });
  $('#pwToggle').addEventListener('click', (e) => {
    const input = $('#loginForm').elements.password;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    e.currentTarget.classList.toggle('on', show);
    e.currentTarget.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  });
  $('#btnLogout').addEventListener('click', logout);

  // Riwayat transaksi (khusus admin)
  $('#btnHistory').addEventListener('click', () => {
    if (!isAdmin()) return toast('Hanya Admin yang dapat melihat riwayat transaksi');
    openModal('historyModal');
    loadAndRenderHistory();
  });
  $('#historyPeriod').addEventListener('click', (e) => {
    if (!isAdmin()) return;
    const b = e.target.closest('.chip'); if (!b) return;
    historyPeriod = b.dataset.period;
    renderHistory();
  });
  $('#historyCashier').addEventListener('change', (e) => {
    if (!isAdmin()) return;
    historyCashier = e.target.value;
    renderHistory();
  });
  $('#historySearch').addEventListener('input', (e) => {
    if (!isAdmin()) return;
    historyQuery = e.target.value;
    renderHistory();
  });
  $('#historyList').addEventListener('click', (e) => {
    if (!isAdmin()) return;
    const b = e.target.closest('[data-hact]'); if (!b) return;
    const no = b.closest('.hrow').dataset.no;
    if (b.dataset.hact === 'view') {
      const tx = historyCache.find((x) => x.no === no);
      if (tx) openReceipt(tx, true);
    } else if (b.dataset.hact === 'void') {
      voidTransaction(no);
    }
  });
  $('#btnExportCsv').addEventListener('click', exportHistoryCSV);

  // Kelola produk & stok (khusus admin)
  $('#btnProducts').addEventListener('click', async () => {
    if (!isAdmin()) return toast('Hanya Admin yang dapat mengelola produk');
    renderProductList();
    openModal('productsModal');
    try {
      const data = await api('/api/products');
      applyProducts(data.products);
      renderProductList();
    } catch (err) {
      toast(err.message);
    }
  });
  $('#productStockFilter').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    productStockFilter = b.dataset.sf;
    renderProductList();
  });
  $('#productSearch').addEventListener('input', (e) => {
    productSearchQuery = e.target.value;
    renderProductList();
  });
  $('#addForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const f = e.target.elements;
    const price = digits(f.price.value);
    const stock = digits(f.stock.value);
    if (!f.name.value.trim() || !price) return toast('Lengkapi nama dan harga');

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/products', {
        method: 'POST',
        body: {
          name: f.name.value.trim(),
          unit: f.unit.value.trim(),
          category: f.category.value.trim() || 'Lainnya',
          price,
          stock,
        },
      });
      applyProducts(data.products);
      renderProductList();
      e.target.reset();
      f.name.focus();
      toast('Produk ditambahkan');
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
  $('#addForm').elements.price.addEventListener('input', (e) => {
    const v = digits(e.target.value); e.target.value = v ? num(v) : '';
  });
  $('#addForm').elements.stock.addEventListener('input', (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    e.target.value = raw === '' ? '' : String(parseInt(raw, 10));
  });
  $('#plist').addEventListener('input', (e) => {
    if (e.target.dataset.f === 'price') {
      const v = digits(e.target.value); e.target.value = v ? num(v) : '';
    } else if (e.target.dataset.f === 'stock') {
      const raw = e.target.value.replace(/\D/g, '');
      e.target.value = raw === '' ? '' : String(parseInt(raw, 10));
    }
  });
  $('#plist').addEventListener('change', async (e) => {
    if (!isAdmin()) return;
    const f = e.target.dataset.f; if (!f) return;
    const p = findProduct(e.target.closest('.prow').dataset.id); if (!p) return;

    const patch = { id: p.id };
    if (f === 'price') {
      const v = digits(e.target.value);
      if (v <= 0) { e.target.value = num(p.price); return toast('Harga harus lebih dari 0'); }
      patch.price = v;
    } else if (f === 'stock') {
      patch.stock = digits(e.target.value);
    } else if (f === 'unit') {
      patch.unit = e.target.value.trim();
    } else if (f === 'category') {
      patch.category = e.target.value.trim() || 'Lainnya';
    } else {
      const v = e.target.value.trim();
      if (!v) { e.target.value = p[f]; return; }
      patch[f] = v;
    }

    try {
      const data = await api('/api/products', { method: 'PATCH', body: patch });
      applyProducts(data.products);
      const fresh = findProduct(p.id);
      if (fresh) {
        e.target.value = f === 'price' ? num(fresh.price) : String(fresh[f]);
        if (f === 'stock') {
          const cell = e.target.closest('.stock-cell');
          const st = stockState(fresh.stock);
          cell.classList.toggle('low', st === 'low');
          cell.classList.toggle('out', st === 'out');
        }
      }
      renderProductFilterCounts();
      $('#catList').innerHTML = [...new Set(products.map((x) => x.category))].map((c) => `<option value="${esc(c)}">`).join('');
    } catch (err) {
      e.target.value = f === 'price' ? num(p.price) : String(p[f]);
      toast(err.message);
    }
  });
  $('#plist').addEventListener('click', async (e) => {
    if (!isAdmin()) return;
    const restockBtn = e.target.closest('[data-pact="restock"]');
    if (restockBtn) {
      const p = findProduct(restockBtn.closest('.prow').dataset.id);
      if (!p) return;
      const raw = prompt(`Tambah stok untuk "${fullName(p)}" (stok saat ini: ${p.stock}):`, '10');
      if (raw === null) return;
      const add = digits(raw);
      if (add <= 0) return toast('Masukkan jumlah stok lebih dari 0');
      try {
        const data = await api('/api/products', { method: 'POST', body: { action: 'restock', id: p.id, add } });
        applyProducts(data.products);
        renderProductList();
        const updated = findProduct(p.id);
        toast(`Stok ${p.name} +${add} (kini ${updated ? updated.stock : p.stock + add})`);
      } catch (err) {
        toast(err.message);
      }
      return;
    }
    const b = e.target.closest('.del'); if (!b) return;
    const id = b.closest('.prow').dataset.id;
    const p = findProduct(id);
    if (!p || !confirm(`Hapus "${fullName(p)}"?`)) return;
    try {
      const data = await api('/api/products', { method: 'DELETE', body: { id } });
      cart.delete(id);
      applyProducts(data.products);
      renderProductList();
    } catch (err) {
      toast(err.message);
    }
  });
  $('#btnResetProducts').addEventListener('click', async () => {
    if (!isAdmin()) return;
    if (!confirm('Kembalikan daftar produk bawaan? Produk yang Anda tambahkan akan hilang.')) return;
    try {
      const data = await api('/api/products', { method: 'POST', body: { action: 'reset' } });
      cart.clear();
      productStockFilter = 'all';
      productSearchQuery = '';
      $('#productSearch').value = '';
      applyProducts(data.products);
      renderProductList();
      toast('Produk bawaan dipulihkan');
    } catch (err) {
      toast(err.message);
    }
  });

  // Kelola pengguna (khusus admin)
  $('#btnUsers').addEventListener('click', () => {
    if (!isAdmin()) return toast('Hanya Admin yang dapat mengelola pengguna');
    openModal('usersModal');
    loadAndRenderUsers();
  });
  $('#addUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const f = e.target.elements;
    const name = f.name.value.trim();
    const username = f.username.value.trim();
    const role = f.role.value === 'admin' ? 'admin' : 'kasir';
    const password = f.password.value;
    if (!name || !username) return toast('Lengkapi nama dan nama pengguna');
    if (/\s/.test(username)) return toast('Nama pengguna tidak boleh mengandung spasi');
    if (password.length < 4) return toast('Kata sandi minimal 4 karakter');

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/users', { method: 'POST', body: { name, username, role, password } });
      users = data.users || [];
      renderUserList();
      e.target.reset();
      f.name.focus();
      toast(`Pengguna "${name}" ditambahkan`);
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
  $('#userList').addEventListener('input', (e) => {
    if (!isAdmin() || e.target.dataset.uf !== 'password') return;
    const saveBtn = e.target.closest('.pw-cell')?.querySelector('[data-uact="save-pw"]');
    if (saveBtn) saveBtn.disabled = !e.target.value;
  });
  $('#userList').addEventListener('keydown', (e) => {
    if (!isAdmin() || e.target.dataset.uf !== 'password' || e.key !== 'Enter') return;
    e.preventDefault();
    const u = findUser(e.target.closest('.urow').dataset.uid);
    changeUserPassword(u, e.target);
  });
  $('#userList').addEventListener('change', async (e) => {
    if (!isAdmin()) return;
    const f = e.target.dataset.uf; if (!f || f === 'password') return;
    const u = findUser(e.target.closest('.urow').dataset.uid); if (!u) return;

    const patch = { id: u.id };
    if (f === 'name') {
      const v = e.target.value.trim();
      if (!v) { e.target.value = u.name; return; }
      patch.name = v;
    } else if (f === 'username') {
      const v = e.target.value.trim();
      if (!v || /\s/.test(v)) { e.target.value = u.username; return toast('Nama pengguna tidak valid'); }
      patch.username = v;
    } else if (f === 'role') {
      patch.role = e.target.value === 'admin' ? 'admin' : 'kasir';
    }

    try {
      const data = await api('/api/users', { method: 'PATCH', body: patch });
      users = data.users || users;
      if (data.currentUser) {
        currentUser = data.currentUser;
        applyAuth();
      }
      if (f === 'role') {
        renderUserList();
        toast(`Peran ${u.name} diubah ke ${roleLabel(patch.role)}`);
      } else {
        toast('Data pengguna diperbarui');
      }
    } catch (err) {
      e.target.value = u[f];
      toast(err.message);
    }
  });
  $('#userList').addEventListener('click', async (e) => {
    if (!isAdmin()) return;
    const savePwBtn = e.target.closest('[data-uact="save-pw"]');
    if (savePwBtn) {
      const row = savePwBtn.closest('.urow');
      const u = findUser(row.dataset.uid);
      const input = row.querySelector('[data-uf="password"]');
      changeUserPassword(u, input);
      return;
    }
    const b = e.target.closest('.del'); if (!b || b.disabled) return;
    const id = b.closest('.urow').dataset.uid;
    const u = findUser(id);
    if (!u) return;
    if (!confirm(`Hapus pengguna "${u.name}" (${u.username})?`)) return;
    try {
      const data = await api('/api/users', { method: 'DELETE', body: { id } });
      users = data.users || [];
      renderUserList();
      toast(`Pengguna "${u.name}" dihapus`);
    } catch (err) {
      toast(err.message);
    }
  });

  // Pengaturan (khusus admin)
  $('#btnSettings').addEventListener('click', () => {
    if (!isAdmin()) return toast('Hanya Admin yang dapat mengubah pengaturan');
    fillSettingsForm();
    openModal('settingsModal');
  });
  $('#settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const f = e.target.elements;
    const body = {};
    for (const k of Object.keys(FALLBACK_SETTINGS)) body[k] = f[k].value.trim();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/settings', { method: 'PUT', body });
      settings = { ...FALLBACK_SETTINGS, ...data.settings };
      renderHeader();
      closeModals();
      toast('Pengaturan disimpan');
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // Tutup modal
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeModals();
    if (e.target.classList.contains('modal') || e.target.classList.contains('receipt-wrap')) closeModals();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return closeModals();
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && currentUser && !document.querySelector('.modal.open')) { e.preventDefault(); el.search.focus(); }
  });

  /* ---------- Init ---------- */
  document.querySelectorAll('[data-logo]').forEach((n) => { n.innerHTML = logoSVG(n.dataset.logo); });
  renderHeader();
  tickClock(); setInterval(tickClock, 15000);
  bootstrap();
})();
