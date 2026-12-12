/* =========================================================
   Kasir Toko Sembako Budi Mulya — logika aplikasi frontend
   Arsitektur Sistem Fitur (Beranda, Penjualan, Pembelian, Kasir,
   Riwayat Transaksi, Pengelolaan Produk, Pengguna, Pengaturan Toko)
   ========================================================= */
(() => {
  'use strict';

  const LOW_STOCK = 5;
  const MIN_RECEIPT_ROWS = 8;
  const SIDEBAR_STORAGE_KEY = 'gcashier_sidebar_hidden';

  const FEATURES = [
    {
      key: 'beranda',
      label: 'Beranda',
      desc: 'Sambutan hangat, inspirasi harian, dan akses cepat ke seluruh fitur Anda.',
      assignable: true,
      defaultChecked: true,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/></svg>',
    },
    {
      key: 'pantauan',
      label: 'Penjualan',
      desc: 'Grafik tren omzet, komposisi produk terjual, dan pantauan stok real-time.',
      assignable: true,
      defaultChecked: true,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    },
    {
      key: 'pembelian',
      label: 'Pembelian',
      desc: 'Catat pembelian stok dari supplier dan sinkronkan otomatis ke Pengelolaan Produk.',
      assignable: true,
      defaultChecked: false,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 3h4l2.4 12.2a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M14 9v4m-2-2h4"/></svg>',
    },
    {
      key: 'kasir',
      label: 'Kasir',
      desc: 'Katalog barang multi-satuan, keranjang pesanan, dan cetak struk pembayaran.',
      assignable: true,
      defaultChecked: true,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    },
    {
      key: 'riwayat',
      label: 'Riwayat Transaksi',
      desc: 'Pantau histori transaksi, cetak ulang struk, batalkan transaksi, dan ekspor data.',
      assignable: true,
      defaultChecked: true,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
    },
    {
      key: 'produk',
      label: 'Pengelolaan Produk',
      desc: 'Kelola daftar barang, harga, stok desimal, restok, dan satuan terhubung.',
      assignable: true,
      defaultChecked: true,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
    },
    {
      key: 'pengguna',
      label: 'Pengguna',
      desc: 'Kelola akun tim, atur centang akses fitur, dan pantau log aktivitas sistem.',
      assignable: false,
      defaultChecked: false,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    },
    {
      key: 'pengaturan',
      label: 'Pengaturan Toko',
      desc: 'Atur identitas toko, alamat, nomor telepon, dan catatan kaki pada struk.',
      assignable: false,
      defaultChecked: false,
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    },
  ];
  const ALL_FEATURE_KEYS = FEATURES.map((f) => f.key);
  const ASSIGNABLE_KEYS = FEATURES.filter((f) => f.assignable).map((f) => f.key);
  const DEFAULT_USER_KEYS = FEATURES.filter((f) => f.assignable && f.defaultChecked).map((f) => f.key);
  const FEATURE_BY_KEY = Object.fromEntries(FEATURES.map((f) => [f.key, f]));

  const LOCK_SVG = '<svg class="perm-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

  const MOTIVATIONS = [
    {
      quote: 'Senyum ramah dan pelayanan tulus hari ini adalah alasan pelanggan kembali dengan bahagia esok hari.',
      sub: 'Semangat melayani dengan sepenuh hati',
    },
    {
      quote: 'Setiap catatan yang rapi dan setiap transaksi yang teliti adalah wujud amanah yang menumbuhkan kepercayaan.',
      sub: 'Ketelitian membawa keberkahan usaha',
    },
    {
      quote: 'Langkah kecil yang dikerjakan konsisten setiap hari akan membangun hasil besar yang membanggakan.',
      sub: 'Terus jaga ritme positif bersama tim',
    },
    {
      quote: 'Rezeki yang berkah tumbuh dari kejujuran, kerja sama yang hangat, dan kesungguhan dalam membantu sesama.',
      sub: 'Kebersamaan membuat pekerjaan terasa lebih ringan',
    },
    {
      quote: 'Tidak ada pekerjaan yang terlalu kecil ketika dikerjakan dengan hati yang lapang dan tanggung jawab penuh.',
      sub: 'Terima kasih atas dedikasi Anda hari ini',
    },
    {
      quote: 'Ketika kita melayani pelanggan seperti keluarga sendiri, toko ini bukan sekadar tempat belanja — tapi rumah kepercayaan.',
      sub: 'Hangat dalam sapa, sigap dalam kerja',
    },
    {
      quote: 'Jangan lupa menarik napas sejenak, minum air, dan tetap jaga kesehatan di sela kesibukan hari ini.',
      sub: 'Kesehatan Anda adalah energi utama tim kita',
    },
    {
      quote: 'Hari yang baik dimulai dari niat yang baik. Mari jadikan setiap transaksi hari ini mudah, cepat, dan menyenangkan.',
      sub: 'Satu semangat, satu tujuan bersama',
    },
  ];

  const FALLBACK_SETTINGS = {
    name: 'Toko Sembako Budi Mulya',
    address: '',
    phone: '',
    note: '',
  };

  // Warna lembut per kategori: [latar, teks]
  const TINTS = {
    'Beras': ['#f3ead8', '#8a6a2f'],
    'Minuman': ['#e2ebf2', '#35607f'],
    'Kopi & Sachet': ['#efe6dd', '#7a5233'],
    'Minyak Goreng': ['#f6e8d5', '#9c641f'],
    'Bumbu & Bahan': ['#f6e4dc', '#9a4a32'],
    'Mie & Camilan': ['#ede5f1', '#6d4a7d'],
    'Rumah Tangga & Perawatan': ['#e3eee7', '#2f6a4c'],
  };
  const EXTRA_TINTS = [['#f1ece0', '#6f6144'], ['#e6ecef', '#3f5966'], ['#f3e6e9', '#87485a'], ['#e9efe1', '#55703a']];
  const CHART_COLORS = ['#1f4d3a', '#b48a4a', '#35607f', '#b4533c', '#6d4a7d', '#55703a', '#7b8780'];

  /* ---------- Helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const num = (n) => Math.round(n).toLocaleString('id-ID');
  const rp = (n) => 'Rp' + num(n);
  const digits = (s) => parseInt(String(s).replace(/\D/g, ''), 10) || 0;
  const roundQty = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 1000) / 1000;
  };
  const floorQty = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.floor(v * 1000 + 1e-9) / 1000;
  };
  const floorWhole = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.floor(v + 1e-9);
  };
  const isWholeNumber = (n) => Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
  const isCombinedUnit = (u) => Boolean(u && Number(u.conversion) > 1);
  const sanitizeIntInput = (s) => {
    const raw = String(s ?? '').replace(/\D/g, '');
    return raw === '' ? '' : String(parseInt(raw, 10));
  };
  const fmtQty = (n) => roundQty(n).toLocaleString('id-ID', { useGrouping: false, maximumFractionDigits: 3 });
  const fmtQtyGrouped = (n) => roundQty(n).toLocaleString('id-ID', { maximumFractionDigits: 3 });
  const fmtStockInput = (n) => String(roundQty(n));
  const sanitizeDecimalInput = (s) => {
    const cleaned = String(s ?? '').replace(/[^0-9.,]/g, '');
    let sep = false;
    let out = '';
    let dec = 0;
    for (const ch of cleaned) {
      if (ch === '.' || ch === ',') {
        if (sep) continue;
        sep = true;
        out += ch;
      } else {
        if (sep) {
          if (dec >= 3) continue;
          dec++;
        }
        out += ch;
      }
    }
    return out;
  };
  const parseDecimal = (s) => {
    if (typeof s === 'number') return Number.isFinite(s) && s >= 0 ? roundQty(s) : NaN;
    const t = String(s ?? '').trim().replace(',', '.');
    if (!t || !/^(?:\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
    const v = Number(t);
    return Number.isFinite(v) && v >= 0 ? roundQty(v) : NaN;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const tint = (cat) => {
    if (TINTS[cat]) return TINTS[cat];
    let h = 0; for (const c of cat) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return EXTRA_TINTS[h % EXTRA_TINTS.length];
  };
  const fullName = (p, u) => {
    const unitLabel = u ? u.unit : p.unit;
    return unitLabel ? `${p.name} ${unitLabel}` : p.name;
  };
  const fmtDateTime = (iso) => {
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const fmtDateTimeSec = (iso) => {
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayStr = () => dateStr(new Date());
  const daysAgoStr = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return dateStr(d);
  };
  const shortUA = (ua) => {
    if (!ua) return '';
    const b = /Edg\//.test(ua) ? 'Edge'
      : /Chrome\//.test(ua) ? 'Chrome'
      : /Firefox\//.test(ua) ? 'Firefox'
      : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const os = /Windows/.test(ua) ? 'Windows'
      : /Android/.test(ua) ? 'Android'
      : /iPhone|iPad/.test(ua) ? 'iOS'
      : /Mac OS/.test(ua) ? 'macOS'
      : /Linux/.test(ua) ? 'Linux' : '';
    return os ? `${b} · ${os}` : b;
  };

  function isLockedAdminUser(u) {
    if (!u) return false;
    return Boolean(
      u.locked ||
      u.id === 'u1' ||
      String(u.username || '').trim().toLowerCase() === 'admin' ||
      String(u.name || '').trim().toLowerCase() === 'admin'
    );
  }

  function userFeatures(u = currentUser) {
    if (!u) return [];
    if (isLockedAdminUser(u)) return [...ALL_FEATURE_KEYS];
    const list = Array.isArray(u.features) ? u.features : DEFAULT_USER_KEYS;
    const set = new Set(list);
    return ASSIGNABLE_KEYS.filter((k) => set.has(k));
  }

  const hasFeature = (key) => Boolean(currentUser && userFeatures(currentUser).includes(key));

  function inDateFilter(iso, period, fromStr, toStr) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return false;
    const t = d.getTime();
    if (period === 'today') {
      const now = new Date();
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    }
    if (fromStr) {
      const [y, m, day] = fromStr.split('-').map(Number);
      const start = new Date(y, m - 1, day, 0, 0, 0, 0).getTime();
      if (t < start) return false;
    }
    if (toStr) {
      const [y, m, day] = toStr.split('-').map(Number);
      const end = new Date(y, m - 1, day, 23, 59, 59, 999).getTime();
      if (t > end) return false;
    }
    return true;
  }

  function sortProducts(list, by, dir) {
    const factor = dir === 'desc' ? -1 : 1;
    return [...list].sort((a, b) => {
      if (by === 'stock') {
        const d = (a.stock - b.stock) * factor;
        return d !== 0 ? d : a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      }
      if (by === 'time') {
        const ta = new Date(a.created_at || 0).getTime();
        const tb = new Date(b.created_at || 0).getTime();
        const d = (ta - tb) * factor;
        return d !== 0 ? d : ((a.sort_order || 0) - (b.sort_order || 0)) * factor;
      }
      const d = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }) * factor;
      return d !== 0 ? d : (a.unit || '').localeCompare(b.unit || '', 'id', { sensitivity: 'base' }) * factor;
    });
  }

  /* ---------- Pure-JS XLSX Builder (OOXML ZIP Store, zero library) ---------- */
  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const dataBytes = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      const crc = crc32(dataBytes);

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  function xmlEsc(v) {
    return String(v ?? '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function colLetters(idx) {
    let s = '';
    let n = idx + 1;
    while (n > 0) {
      const r = (n - 1) % 26;
      s = String.fromCharCode(65 + r) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function buildXlsxBlob(headers, rows, sheetName = 'Riwayat Transaksi') {
    const defaultWidths = [20, 19, 18, 26, 12, 14, 16, 15, 15, 14, 15, 22];
    const colsXml = headers.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${defaultWidths[i] || 16}" customWidth="1"/>`).join('');

    const headerCells = headers.map((h, ci) =>
      `<c r="${colLetters(ci)}1" t="inlineStr" s="1"><is><t>${xmlEsc(h)}</t></is></c>`
    ).join('');

    const dataRowsXml = rows.map((row, ri) => {
      const rnum = ri + 2;
      const cells = row.map((val, ci) => {
        const ref = `${colLetters(ci)}${rnum}`;
        if (typeof val === 'number' && Number.isFinite(val)) {
          const styleIdx = Number.isInteger(val) ? 2 : 0;
          return `<c r="${ref}" s="${styleIdx}"><v>${val}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(val)}</t></is></c>`;
      }).join('');
      return `<row r="${rnum}">${cells}</row>`;
    }).join('');

    const sheetXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<cols>${colsXml}</cols>` +
      `<sheetData><row r="1">${headerCells}</row>${dataRowsXml}</sheetData>` +
      `</worksheet>`;

    const stylesXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
      `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6EFE9"/><bgColor indexed="64"/></patternFill></fill></fills>` +
      `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="3">` +
      `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
      `<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>` +
      `<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
      `</cellXfs></styleSheet>`;

    const workbookXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${xmlEsc(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets>` +
      `</workbook>`;

    const wbRelsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `</Relationships>`;

    const relsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`;

    const contentTypesXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      `</Types>`;

    return buildZip([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: relsXml },
      { name: 'xl/workbook.xml', data: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', data: wbRelsXml },
      { name: 'xl/styles.xml', data: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', data: sheetXml },
    ]);
  }

  /* ---------- State ---------- */
  let products = [];
  let users = [];
  let historyCache = [];
  let historyCashiers = [];
  let purchasesCache = [];
  let purchaseSuppliers = [];
  let logsCache = [];
  let settings = { ...FALLBACK_SETTINGS };
  let currentUser = null;
  let activeFeature = 'beranda';
  let quoteIndex = new Date().getDate() % MOTIVATIONS.length;
  let sidebarHidden = false;
  try { sidebarHidden = localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'; } catch {}

  // Cart: unitId -> qty (multi-satuan terhubung!)
  const cart = new Map();
  const selectedUnitByProduct = new Map();
  let activeCat = 'Semua';
  let query = '';
  let catalogSortBy = 'name';
  let catalogSortDir = 'asc';

  let lastTx = null;
  let paying = false;
  let lastSyncAt = 0;

  // Filter Pengelolaan Produk
  let productStockFilter = 'all';
  let productSearchQuery = '';
  let productSortBy = 'name';
  let productSortDir = 'asc';
  let addingUnitForProduct = null;

  // Filter Riwayat Transaksi
  let historyPeriod = 'today';
  let historyFrom = daysAgoStr(7);
  let historyTo = todayStr();
  let historyCashier = 'all';
  let historyQuery = '';

  // Filter Penjualan
  let dashPeriod = 'today';
  let dashFrom = daysAgoStr(7);
  let dashTo = todayStr();
  let dashProduct = 'all';
  let dashMetric = 'revenue';

  // Filter Pembelian
  let purchasePeriod = 'today';
  let purchaseFrom = daysAgoStr(7);
  let purchaseTo = todayStr();
  let purchaseSupplier = 'all';
  let purchaseQuery = '';

  // Filter Log Aktivitas
  let logCategoryFilter = 'all';
  let logPeriod = 'today';
  let logFrom = daysAgoStr(7);
  let logTo = todayStr();
  let logQuery = '';

  const el = {
    grid: $('#grid'), chips: $('#chips'), search: $('#search'),
    cartItems: $('#cartItems'), cartCount: $('#cartCount'),
    subtotalRow: $('#subtotalRow'), subtotal: $('#subtotal'), discount: $('#discount'), total: $('#total'),
    buyer: $('#buyer'), cash: $('#cash'), quickCash: $('#quickCash'), change: $('#change'), changeRow: $('#changeRow'),
    btnPay: $('#btnPay'), receipt: $('#receipt'), toast: $('#toast'),
    lowStockBadge: $('#lowStockBadge'), menuLowBadge: $('#menuLowBadge'), showSidebarBadge: $('#showSidebarBadge'),
    btnMenu: $('#btnMenu'), btnToggleSidebar: $('#btnToggleSidebar'),
    sidebar: $('#sidebar'), sideNav: $('#sideNav'), navBackdrop: $('#navBackdrop'),
    mobileCartBar: $('#mobileCartBar'), mcbCount: $('#mcbCount'),
    mcbTotal: $('#mcbTotal'), mcbMeta: $('#mcbMeta'), cartSection: $('#cartSection'),
  };

  const findProduct = (id) => products.find((p) => p.id === id);
  const findUser = (id) => users.find((u) => u.id === id);
  const getUnits = (p) => (Array.isArray(p.units) && p.units.length ? p.units : [{
    id: `pu_${p.id}_base`, product_id: p.id, unit: p.unit || '', price: p.price, conversion: 1, is_base: true, stock: p.stock,
  }]);
  const getBaseUnit = (p) => getUnits(p).find((u) => u.is_base) || getUnits(p)[0];
  const findUnit = (unitId) => {
    for (const p of products) {
      for (const u of getUnits(p)) {
        if (u.id === unitId) return { p, u };
      }
    }
    return null;
  };
  const getSelectedUnit = (p) => {
    const units = getUnits(p);
    const chosenId = selectedUnitByProduct.get(p.id);
    if (chosenId) {
      const hit = units.find((u) => u.id === chosenId);
      if (hit) return hit;
    }
    return units.find((u) => u.price > 0) || units[0];
  };
  const hasUnpricedUnit = (p) => getUnits(p).some((u) => u.price <= 0);
  const productUsedBase = (productId, excludeUnitId = null) => {
    let used = 0;
    for (const [uid, qty] of cart) {
      if (uid === excludeUnitId) continue;
      const found = findUnit(uid);
      if (found && found.p.id === productId) used += qty * found.u.conversion;
    }
    return roundQty(used);
  };
  const maxQtyForUnit = (p, u) => {
    const avail = Math.max(0, roundQty(p.stock - productUsedBase(p.id, u.id)));
    return isCombinedUnit(u) ? floorWhole(avail / u.conversion) : avail;
  };
  const productCartTotalQty = (productId) => {
    let total = 0;
    for (const [uid, qty] of cart) {
      const found = findUnit(uid);
      if (found && found.p.id === productId) total += qty;
    }
    return roundQty(total);
  };
  const cartLines = () => [...cart].map(([uid, qty]) => {
    const found = findUnit(uid);
    return found ? { p: found.p, u: found.u, qty } : null;
  }).filter(Boolean);
  const cartSubtotal = () => cartLines().reduce((s, l) => s + Math.round(l.u.price * l.qty), 0);
  const cartDiscount = () => {
    const sub = cartSubtotal();
    const raw = digits(el.discount?.value || '');
    return Math.min(Math.max(0, raw), sub);
  };
  const cartTotal = () => Math.max(0, cartSubtotal() - cartDiscount());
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
        if (el.buyer) el.buyer.value = '';
        if (el.discount) el.discount.value = '';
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

  /* ---------- Sidebar, Mobile Drawer & Feature Router ---------- */
  function openNav() {
    if (!el.sidebar) return;
    el.sidebar.classList.add('open');
    if (el.navBackdrop) {
      el.navBackdrop.classList.add('open');
      el.navBackdrop.setAttribute('aria-hidden', 'false');
    }
    if (el.btnMenu) el.btnMenu.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
  }

  function closeNav() {
    if (!el.sidebar) return;
    el.sidebar.classList.remove('open');
    if (el.navBackdrop) {
      el.navBackdrop.classList.remove('open');
      el.navBackdrop.setAttribute('aria-hidden', 'true');
    }
    if (el.btnMenu) el.btnMenu.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  }

  function toggleNav() {
    if (el.sidebar?.classList.contains('open')) closeNav();
    else openNav();
  }

  function renderHeader() {
    $('#storeNameHeader').textContent = settings.name;
    $('#mobileStoreName').textContent = settings.name;
    $('#loginStore').textContent = settings.name;
    const featLabel = FEATURE_BY_KEY[activeFeature]?.label || 'Kasir';
    $('#mobileActiveTitle').textContent = featLabel;
    document.title = currentUser ? `${featLabel} · ${settings.name}` : `Masuk · ${settings.name}`;
  }

  function syncSidebarToggle() {
    document.body.classList.toggle('sidebar-hidden', sidebarHidden);
    if (el.btnToggleSidebar) {
      const label = sidebarHidden ? 'Tampilkan menu' : 'Sembunyikan menu';
      el.btnToggleSidebar.title = label;
      el.btnToggleSidebar.setAttribute('aria-label', label);
      el.btnToggleSidebar.setAttribute('aria-expanded', String(!sidebarHidden));
    }
  }

  function setSidebarHidden(hidden) {
    sidebarHidden = Boolean(hidden);
    syncSidebarToggle();
    try { localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarHidden ? '1' : '0'); } catch {}
  }

  function updateLowStockBadge() {
    const showForUser = hasFeature('produk');
    const lowCount = showForUser ? products.filter((p) => p.stock <= LOW_STOCK).length : 0;
    const hasOut = showForUser && products.some((p) => p.stock <= 0);
    const badges = [el.lowStockBadge, el.menuLowBadge, el.showSidebarBadge].filter(Boolean);
    for (const badge of badges) {
      if (!lowCount) {
        badge.hidden = true;
        badge.textContent = '';
        badge.classList.remove('danger');
      } else {
        badge.hidden = false;
        badge.textContent = String(lowCount);
        badge.classList.toggle('danger', hasOut);
      }
    }
  }

  function renderSidebarNav() {
    const allowed = new Set(userFeatures(currentUser));
    el.sideNav.querySelectorAll('[data-nav]').forEach((btn) => {
      const key = btn.dataset.nav;
      btn.hidden = !allowed.has(key);
      btn.classList.toggle('active', key === activeFeature);
      btn.setAttribute('aria-current', key === activeFeature ? 'page' : 'false');
    });
  }

  function switchFeature(key, { skipScroll = false } = {}) {
    if (!currentUser) return;
    closeNav();
    closeExportMenu();

    const allowed = userFeatures(currentUser);
    let target = key;
    if (!allowed.includes(target)) {
      target = allowed[0] || 'no-access';
    }
    activeFeature = target;

    document.querySelectorAll('.feature-page[data-page]').forEach((sec) => {
      sec.hidden = sec.dataset.page !== activeFeature;
    });
    renderSidebarNav();
    renderHeader();
    updateMobileCartBar();

    if (!skipScroll) window.scrollTo({ top: 0, behavior: 'auto' });

    if (activeFeature === 'beranda') {
      renderBeranda();
    } else if (activeFeature === 'pantauan') {
      loadAdminDashboard();
    } else if (activeFeature === 'pembelian') {
      populatePurchaseDatalists();
      ensurePurchaseItemRow();
      syncAllPurchaseRowMatches();
      loadAndRenderPurchases();
    } else if (activeFeature === 'kasir') {
      renderChips();
      renderGrid();
      renderCart();
      refreshProductsSilent();
      if (window.innerWidth > 640 && !document.querySelector('.modal.open')) {
        el.search.focus();
      }
    } else if (activeFeature === 'riwayat') {
      loadAndRenderHistory();
    } else if (activeFeature === 'produk') {
      addingUnitForProduct = null;
      renderProductList();
      refreshProductsForManager();
    } else if (activeFeature === 'pengguna') {
      renderAddUserFeatureChecks();
      loadAndRenderUsers();
      loadAndRenderLogs();
    } else if (activeFeature === 'pengaturan') {
      fillSettingsForm();
      renderSettingsPreview();
    }
  }

  function updateSortButton(btn, dir) {
    btn.querySelector('.sort-arrow').textContent = dir === 'asc' ? '↑' : '↓';
    btn.querySelector('.sort-label').textContent = dir === 'asc' ? 'Kecil → Besar' : 'Besar → Kecil';
  }

  function clearViews() {
    users = [];
    historyCache = [];
    historyCashiers = [];
    purchasesCache = [];
    purchaseSuppliers = [];
    logsCache = [];
    addingUnitForProduct = null;
    $('#userList').innerHTML = '';
    $('#historyList').innerHTML = '';
    $('#historyStats').innerHTML = '';
    $('#purchaseList').innerHTML = '';
    $('#purchaseStats').innerHTML = '';
    $('#plist').innerHTML = '';
    $('#logList').innerHTML = '';
    $('#dashStats').innerHTML = '';
    $('#salesBarChart').innerHTML = '';
    $('#salesPieChart').innerHTML = '';
    $('#pieLegend').innerHTML = '';
    $('#topProductsList').innerHTML = '';
    $('#lowStockList').innerHTML = '';
    $('#homeFeatureCards').innerHTML = '';
    $('#addUserForm').reset();
    resetPurchaseForm();
  }

  /* ---------- Beranda (Sambutan Hangat & Motivasi) ---------- */
  function timeGreetingInfo() {
    const h = new Date().getHours();
    if (h >= 4 && h < 11) {
      return {
        pill: 'Selamat Pagi',
        salutation: 'Selamat pagi',
        warm: 'Semoga pagi ini membawa energi segar, kemudahan dalam setiap urusan, dan pelanggan yang ramah sepanjang hari.',
      };
    }
    if (h >= 11 && h < 15) {
      return {
        pill: 'Selamat Siang',
        salutation: 'Selamat siang',
        warm: 'Tetap semangat melayani dengan senyum hangat! Jangan lupa jeda sejenak untuk minum dan menjaga tenaga.',
      };
    }
    if (h >= 15 && h < 18) {
      return {
        pill: 'Selamat Sore',
        salutation: 'Selamat sore',
        warm: 'Terima kasih atas kerja keras hari ini. Mari tuntaskan aktivitas sore ini dengan tenang, rapi, dan penuh syukur.',
      };
    }
    return {
      pill: 'Selamat Malam',
      salutation: 'Selamat malam',
      warm: 'Terima kasih telah menjaga pelayanan toko tetap berjalan baik. Semoga semua lelah hari ini berbuah berkah dan istirahat yang nyenyak.',
    };
  }

  function renderBerandaQuote() {
    const m = MOTIVATIONS[quoteIndex % MOTIVATIONS.length];
    $('#homeQuoteText').textContent = m.quote;
    $('#homeQuoteSub').textContent = `${m.sub} · ${settings.name}`;
  }

  function renderBeranda() {
    if (!currentUser) return;
    const info = timeGreetingInfo();
    const d = new Date();
    const dateLong = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#homeTimePill').textContent = info.pill;
    $('#homeDateText').textContent = dateLong;
    $('#homeGreeting').textContent = `${info.salutation}, ${currentUser.name}!`;
    $('#homeWarmText').textContent = info.warm;
    renderBerandaQuote();

    const allowed = userFeatures(currentUser).filter((k) => k !== 'beranda');
    const lowCount = products.filter((p) => p.stock <= LOW_STOCK).length;
    const outCount = products.filter((p) => p.stock <= 0).length;

    const container = $('#homeFeatureCards');
    if (!allowed.length) {
      container.innerHTML = `<div class="empty">Belum ada fitur operasional tambahan yang aktif untuk akun Anda.</div>`;
      return;
    }

    container.innerHTML = allowed.map((key) => {
      const f = FEATURE_BY_KEY[key];
      let badgeHtml = '';
      if (key === 'produk' && lowCount > 0) {
        badgeHtml = `<span class="pill ${outCount ? 'fail' : 'warn'}">${lowCount} stok menipis</span>`;
      } else if (key === 'pengguna' || key === 'pengaturan') {
        badgeHtml = `<span class="pill self">Khusus Admin</span>`;
      }
      return `
        <button type="button" class="home-card" data-jump="${esc(f.key)}">
          <div class="home-card-top">
            <span class="home-card-icon">${f.icon}</span>
            ${badgeHtml}
          </div>
          <div>
            <div class="home-card-title">${esc(f.label)}</div>
            <p class="home-card-desc">${esc(f.desc)}</p>
          </div>
          <span class="home-card-cta">Buka ${esc(f.label)} →</span>
        </button>`;
    }).join('');
  }

  /* ---------- Auth & Bootstrap ---------- */
  function applyAuth() {
    closeNav();
    document.body.classList.toggle('locked', !currentUser);
    if (currentUser) {
      $('#userName').textContent = currentUser.name;
      $('#userHandle').textContent = isLockedAdminUser(currentUser) ? 'Admin Utama · Semua Fitur' : `@${currentUser.username}`;
      $('#userAvatar').textContent = initials(currentUser.name || currentUser.username).slice(0, 1) || 'U';
      updateLowStockBadge();
      const allowed = userFeatures(currentUser);
      const initial = allowed.includes('beranda') ? 'beranda' : (allowed[0] || 'no-access');
      switchFeature(initial, { skipScroll: true });
    } else {
      products = [];
      cart.clear();
      clearViews();
      renderChips();
      renderGrid();
      renderCart();
      updateLowStockBadge();
      renderHeader();
      const f = $('#loginForm');
      f.reset();
      if (window.innerWidth > 640) f.elements.username.focus();
    }
  }

  function applyProducts(list) {
    products = Array.isArray(list) ? list : [];
    lastSyncAt = Date.now();
    syncCartWithStock();
    updateLowStockBadge();
    if (activeFeature === 'kasir') {
      renderChips();
      renderGrid();
      renderCart();
    } else if (activeFeature === 'produk') {
      renderProductList();
    } else if (activeFeature === 'pembelian') {
      populatePurchaseDatalists();
      syncAllPurchaseRowMatches();
    } else if (activeFeature === 'pantauan') {
      renderAdminDashboard();
    } else if (activeFeature === 'beranda') {
      renderBeranda();
    }
  }

  async function refreshProductsSilent() {
    if (!currentUser || Date.now() - lastSyncAt < 15000) return;
    if (!['beranda', 'pantauan', 'pembelian', 'kasir', 'riwayat', 'produk'].some(hasFeature)) return;
    try {
      const data = await api('/api/products');
      applyProducts(data.products);
    } catch {}
  }

  async function refreshProductsForManager() {
    if (!hasFeature('produk')) return;
    try {
      const data = await api('/api/products');
      applyProducts(data.products);
      renderProductList();
    } catch (err) {
      toast(err.message);
    }
  }

  async function bootstrap() {
    syncSidebarToggle();
    $('#historyFrom').value = historyFrom;
    $('#historyTo').value = historyTo;
    $('#purchaseFrom').value = purchaseFrom;
    $('#purchaseTo').value = purchaseTo;
    $('#dashFrom').value = dashFrom;
    $('#dashTo').value = dashTo;
    $('#logFrom').value = logFrom;
    $('#logTo').value = logTo;
    updateSortButton($('#catalogSortDir'), catalogSortDir);
    updateSortButton($('#productSortDir'), productSortDir);

    try {
      const data = await api('/api/auth', { skipAuthReset: true });
      if (data.settings) settings = { ...FALLBACK_SETTINGS, ...data.settings };
      renderHeader();
      if (data.setupWarning) $('#loginError').textContent = data.setupWarning;
      if (data.user) {
        currentUser = data.user;
        products = Array.isArray(data.products) ? data.products : [];
        lastSyncAt = Date.now();
      }
    } catch (err) {
      renderHeader();
      $('#loginError').textContent = err.message;
    }
    applyAuth();
  }

  async function logout() {
    closeNav();
    if (hasFeature('kasir') && cart.size && !confirm('Pesanan di keranjang yang belum dibayar akan dihapus. Tetap keluar?')) return;
    try {
      await api('/api/auth', { method: 'POST', body: { action: 'logout' }, skipAuthReset: true });
    } catch {}
    currentUser = null;
    cart.clear();
    if (el.buyer) el.buyer.value = '';
    if (el.discount) el.discount.value = '';
    el.cash.value = '';
    $('#loginError').textContent = '';
    closeModals();
    applyAuth();
  }

  function tickClock() {
    const d = new Date();
    const date = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    $('#clock').textContent = `${date} · ${pad(d.getHours())}.${pad(d.getMinutes())}`;
  }

  /* ---------- Kasir: Catalog ---------- */
  function categories() {
    return ['Semua', ...new Set(products.map((p) => p.category))];
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCat !== 'Semua' && p.category !== activeCat) return false;
      if (!q) return true;
      const unitsStr = getUnits(p).map((u) => u.unit).join(' ');
      return `${p.name} ${unitsStr} ${p.category}`.toLowerCase().includes(q);
    });
    return sortProducts(list, catalogSortBy, catalogSortDir);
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
      const units = getUnits(p);
      const sel = getSelectedUnit(p);
      const selStock = isCombinedUnit(sel) ? floorWhole(sel.stock) : roundQty(sel.stock);
      const qtyInCart = productCartTotalQty(p.id);
      const st = stockState(selStock);
      const unpriced = sel.price <= 0;
      const stockText = st === 'out' ? 'Habis' : st === 'low' ? `Sisa ${fmtQty(selStock)}` : `Stok ${fmtQty(selStock)}`;
      const unitArea = units.length > 1
        ? `<div class="card-units">${units.map((u) => {
            const uStock = isCombinedUnit(u) ? floorWhole(u.stock) : roundQty(u.stock);
            return `
            <button type="button" class="unit-pill${u.id === sel.id ? ' active' : ''}${uStock <= 0 ? ' out' : ''}" data-pick-unit="${esc(u.id)}" data-pid="${esc(p.id)}">
              ${esc(u.unit || 'Satuan')}
            </button>`;
          }).join('')}</div>`
        : `<span class="unit">${esc(sel.unit || '—')}</span>`;

      return `<div class="card${qtyInCart ? ' in-cart' : ''}${st === 'out' ? ' out-of-stock' : ''}${unpriced ? ' unpriced' : ''}" role="button" tabindex="0" data-id="${esc(p.id)}" style="animation-delay:${Math.min(i, 16) * 16}ms">
        ${qtyInCart ? `<span class="badge">${fmtQty(qtyInCart)}</span>` : ''}
        <span class="mono" style="background:${bg};color:${fg}">${esc(initials(p.name))}</span>
        <div>
          <span class="name">${esc(p.name)}</span>
          ${unitArea}
        </div>
        <div class="card-foot">
          <span class="price${unpriced ? ' unset' : ''}">${unpriced ? 'Belum ada harga' : rp(sel.price)}</span>
          <span class="stock${st !== 'ok' ? ' ' + st : ''}">${stockText}</span>
        </div>
      </div>`;
    }).join('');
  }

  function updateCardBadges() {
    el.grid.querySelectorAll('.card').forEach((card) => {
      const qty = productCartTotalQty(card.dataset.id);
      card.classList.toggle('in-cart', qty > 0);
      let badge = card.querySelector('.badge');
      if (qty > 0) {
        if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; card.prepend(badge); }
        badge.textContent = fmtQty(qty);
      } else if (badge) badge.remove();
    });
  }

  /* ---------- Kasir: Cart & Linked Multi-Unit Stock Enforcement ---------- */
  function syncCartWithStock() {
    let changed = false;
    for (const [uid, qty] of [...cart]) {
      const found = findUnit(uid);
      if (!found) {
        cart.delete(uid);
        changed = true;
        continue;
      }
      const maxQ = maxQtyForUnit(found.p, found.u);
      if (maxQ <= 0) {
        cart.delete(uid);
        changed = true;
      } else if (qty > maxQ) {
        cart.set(uid, maxQ);
        changed = true;
      }
    }
    return changed;
  }

  function addToCart(unitId, n = 1) {
    const found = findUnit(unitId);
    if (!found) return false;
    const { p, u } = found;
    const cur = cart.get(unitId) || 0;
    const next = roundQty(cur + n);
    if (n > 0) {
      if (u.price <= 0) {
        toast(`Harga ${fullName(p, u)} belum diatur`);
        return false;
      }
      const maxQ = maxQtyForUnit(p, u);
      if (maxQ <= 0) {
        toast(`Stok ${fullName(p, u)} habis`);
        return false;
      }
      if (next > maxQ) {
        if (cur < maxQ) { cart.set(unitId, maxQ); renderCart(); }
        toast(`Stok ${fullName(p, u)} tersisa ${fmtQty(maxQ)}`);
        return false;
      }
    }
    if (next <= 0) cart.delete(unitId);
    else cart.set(unitId, Math.min(next, 9999));
    renderCart();
    return true;
  }

  function setQty(unitId, qty) {
    const found = findUnit(unitId);
    const cleanQty = roundQty(qty);
    if (!found || cleanQty <= 0) {
      cart.delete(unitId);
    } else {
      const { p, u } = found;
      if (isCombinedUnit(u) && !isWholeNumber(cleanQty)) {
        toast(`Jumlah untuk satuan gabungan (${u.unit || 'gabungan'}) harus bilangan bulat`);
        renderCart();
        return;
      }
      const nextQty = isCombinedUnit(u) ? Math.round(cleanQty) : cleanQty;
      const maxQ = maxQtyForUnit(p, u);
      if (maxQ <= 0) {
        cart.delete(unitId);
        toast(`Stok ${fullName(p, u)} habis`);
      } else if (nextQty > maxQ) {
        cart.set(unitId, maxQ);
        toast(`Stok ${fullName(p, u)} tersisa ${fmtQty(maxQ)}`);
      } else {
        cart.set(unitId, Math.min(nextQty, 9999));
      }
    }
    renderCart();
  }

  function renderCart() {
    const lines = cartLines();
    const totalQty = roundQty(lines.reduce((s, l) => s + l.qty, 0));
    el.cartCount.textContent = lines.length ? `${lines.length} jenis · ${fmtQty(totalQty)} item` : 'Belum ada barang';
    if (el.cartSection) el.cartSection.classList.toggle('is-empty', !lines.length);

    if (!lines.length) {
      el.cartItems.innerHTML = `<div class="empty">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>
        <span>Pilih barang di katalog di bawah untuk mulai transaksi</span></div>`;
    } else {
      el.cartItems.innerHTML = lines.map(({ p, u, qty }) => {
        const combined = isCombinedUnit(u);
        const maxQ = maxQtyForUnit(p, u);
        return `
        <div class="item" data-uid="${esc(u.id)}">
          <div>
            <div class="item-name">${esc(p.name)}${u.unit ? ` <span class="muted">(${esc(u.unit)})</span>` : ''}</div>
            <div class="item-sub">${rp(u.price)} · Sisa maks ${fmtQty(maxQ)}${combined ? ` (isi ${u.conversion})` : ''}</div>
          </div>
          <div class="item-total">${rp(Math.round(u.price * qty))}</div>
          <div class="stepper">
            <button data-act="dec" aria-label="Kurangi">−</button>
            <input data-act="qty" value="${combined ? String(Math.round(qty)) : fmtStockInput(qty)}" inputmode="${combined ? 'numeric' : 'decimal'}" aria-label="Jumlah" />
            <button data-act="inc" aria-label="Tambah"${qty >= maxQ ? ' disabled' : ''}>+</button>
          </div>
          <button class="remove" data-act="remove">Hapus</button>
        </div>`;
      }).join('');
    }
    updateCardBadges();
    renderTotals();
    updateMobileCartBar();
  }

  function updateMobileCartBar() {
    if (!el.mobileCartBar) return;
    const lines = cartLines();
    if (!currentUser || activeFeature !== 'kasir' || !lines.length) {
      el.mobileCartBar.hidden = true;
      document.body.classList.remove('has-mobile-cart');
      return;
    }
    const totalQty = roundQty(lines.reduce((s, l) => s + l.qty, 0));
    el.mcbCount.textContent = fmtQty(totalQty);
    el.mcbTotal.textContent = rp(cartTotal());
    el.mcbMeta.textContent = `${lines.length} jenis barang`;
    el.mobileCartBar.hidden = false;
    document.body.classList.add('has-mobile-cart');
  }

  function renderTotals() {
    const lines = cartLines();
    const sub = cartSubtotal();
    const disc = cartDiscount();
    const total = Math.max(0, sub - disc);
    if (el.subtotalRow && el.subtotal) {
      el.subtotalRow.hidden = !(lines.length && disc > 0);
      el.subtotal.textContent = rp(sub);
    }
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
    el.btnPay.disabled = paying || !(lines.length > 0 && cash >= total);
    renderQuickCash(total);
    updateMobileCartBar();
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
    if (paying || !hasFeature('kasir')) return;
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
          discount: cartDiscount(),
          buyer: (el.buyer?.value || '').trim(),
          items: lines.map(({ p, u, qty }) => ({ id: p.id, unitId: u.id, qty })),
        },
      });
      cart.clear();
      if (el.buyer) el.buyer.value = '';
      if (el.discount) el.discount.value = '';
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
    lastTx = tx;
    $('#btnNew').hidden = fromHistory || !hasFeature('kasir');
    renderReceipt(tx);
    openModal('receiptModal');
    fitPaper();
  }

  function receiptItemParts(item) {
    const unit = String(item.unit || '').trim();
    let prodName = String(item.productName || '').trim();
    if (!prodName) {
      const raw = String(item.name || '').replace(/\u00a0/g, ' ').trim();
      if (unit && raw.toLowerCase().endsWith(' ' + unit.toLowerCase())) {
        prodName = raw.slice(0, -(unit.length + 1)).trim();
      } else {
        prodName = raw;
      }
    }
    return { prodName: prodName || '—', unit: unit || '—' };
  }

  function renderReceipt(tx) {
    const when = fmtDateTime(tx.date);
    const qtyTotal = roundQty(tx.items.reduce((s, i) => s + (Number(i.qty) || 0), 0));
    const contact = [settings.address, settings.phone && `Telp. ${settings.phone}`].filter(Boolean);
    const discount = Math.max(0, Math.round(Number(tx.discount) || 0));
    const subtotal = Number(tx.subtotal) > 0 ? Math.round(Number(tx.subtotal)) : Math.round((Number(tx.total) || 0) + discount);
    const minRows = discount > 0 ? Math.max(1, MIN_RECEIPT_ROWS - 1) : MIN_RECEIPT_ROWS;
    const fillerCount = Math.max(0, minRows - tx.items.length);
    const fillerRows = Array.from({ length: fillerCount }, () =>
      `<tr class="r-empty-row" aria-hidden="true"><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>`
    ).join('');

    el.receipt.innerHTML = `
      <header class="r-top">
        <div class="r-left">
          <div class="r-brand">
            <div class="r-logo"><img src="/logo.png" alt="Logo" /></div>
            <div>
              <h3>${esc(settings.name)}</h3>
              ${contact.map((c) => `<p>${esc(c)}</p>`).join('')}
            </div>
          </div>
          <div class="r-no"><span>No.</span><strong>${esc(tx.no)}</strong></div>
        </div>
        <div class="r-doc">
          <div class="r-title">Struk Pembayaran${tx.voided ? '<span class="r-void">Dibatalkan</span>' : ''}</div>
          <dl class="r-meta">
            <dt>Pembeli</dt><dd>${tx.buyer ? esc(tx.buyer) : '&nbsp;'}</dd>
            <dt>Tanggal</dt><dd>${when}</dd>
            ${tx.cashier ? `<dt>Kasir</dt><dd>${esc(tx.cashier)}</dd>` : ''}
          </dl>
        </div>
      </header>

      <table class="r-table">
        <thead><tr><th>Nama Barang</th><th>Jumlah</th><th>Satuan</th><th>Harga</th><th>Total</th></tr></thead>
        <tbody>
          ${tx.items.map((i) => {
            const { prodName, unit } = receiptItemParts(i);
            return `<tr><td>${esc(prodName)}</td><td>${fmtQty(i.qty)}</td><td>${esc(unit)}</td><td>${rp(i.price)}</td><td>${rp(i.total)}</td></tr>`;
          }).join('')}
          ${fillerRows}
        </tbody>
      </table>

      <footer class="r-bottom">
        <div class="r-note">
          <div class="thanks">Terima kasih atas kunjungan Anda</div>
          ${settings.note ? `<div>${esc(settings.note).replace(/\n/g, '<br/>')}</div>` : ''}
        </div>
        <div class="r-sum">
          <div><span>Jumlah item</span><span>${fmtQty(qtyTotal)}</span></div>
          ${discount > 0 ? `<div><span>Subtotal</span><span>${rp(subtotal)}</span></div><div class="r-disc"><span>Potongan</span><span>−${rp(discount)}</span></div>` : ''}
          <div class="grand"><span>Total</span><span>${rp(tx.total)}</span></div>
          <div><span>Tunai</span><span>${rp(tx.cash)}</span></div>
          <div><span>Kembalian</span><span>${rp(tx.change)}</span></div>
        </div>
      </footer>`;
  }

  function fitPaper() {
    const paper = $('#paper');
    if (!paper || !$('#receiptModal').classList.contains('open')) return;
    paper.style.zoom = '';
    const w = paper.offsetWidth;
    const padX = window.innerWidth <= 640 ? 28 : 64;
    const avail = Math.max(240, window.innerWidth - padX);
    if (w > avail) paper.style.zoom = (avail / w).toFixed(3);
  }

  /* ---------- Unduh PNG (A5 Landscape: 21 × 14,8 cm) ---------- */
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
      name: `600 20px ${SERIF}`, contact: `400 11px ${SANS}`,
      title: `700 10px ${SANS}`, voidTag: `700 9px ${SANS}`, dt: `400 11px ${SANS}`, dd: `600 11px ${SANS}`,
      th: `700 9.5px ${SANS}`, td: `400 12px ${SANS}`, tdb: `700 12px ${SANS}`,
      thanks: `italic 500 15.5px ${SERIF}`, note: `400 11px ${SANS}`,
      sum: `400 12px ${SANS}`, grandL: `700 11.5px ${SANS}`, grandR: `600 19px ${SERIF}`,
    };
    if (document.fonts) await Promise.all(Object.values(F).map((f) => document.fonts.load(f).catch(() => {})));

    const INK = '#1c1f1d', MUTED = '#5b615d', SOFT = '#6b716d', RULE = '#cfcac0', DOT = '#d9d4ca', DANGER = '#b4533c';
    // A5 Landscape: 210mm x 148mm @ 96dpi -> 794 x 559 px
    const W = 794, MIN_H = 559, PX = 41.6, PT = 34, PB = 34;
    const x0 = PX, x1 = W - PX;
    const LH = (fs) => fs * 1.42;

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
    const meta = [['Pembeli', tx.buyer || ''], ['Tanggal', when], ...(tx.cashier ? [['Kasir', tx.cashier]] : [])];

    const nameLH = 20 * 1.15;
    const brandH = nameLH + 2 + contact.length * LH(11);
    const brandRowH = Math.max(48, brandH);
    const noLineH = LH(11);
    const leftH = brandRowH + 5 + noLineH;
    const titleH = LH(10), metaH = LH(11);
    const docH = titleH + 5 + meta.length * metaH + (meta.length - 1);
    const headH = Math.max(leftH, docH);

    // 5 kolom: Nama Barang | Jumlah | Satuan | Harga | Total
    const C5 = 120, C4 = 112, C3 = 88, C2 = 64;
    const nameMax = x1 - x0 - C5 - C4 - C3 - C2 - 10;
    const tdLH = LH(12);
    const rows = tx.items.map((i) => {
      const { prodName, unit } = receiptItemParts(i);
      return { i, prodName, unit, lines: wrap(F.td, prodName, nameMax) };
    });
    const discount = Math.max(0, Math.round(Number(tx.discount) || 0));
    const subtotal = Number(tx.subtotal) > 0 ? Math.round(Number(tx.subtotal)) : Math.round((Number(tx.total) || 0) + discount);
    const minRows = discount > 0 ? Math.max(1, MIN_RECEIPT_ROWS - 1) : MIN_RECEIPT_ROWS;
    const fillerCount = Math.max(0, minRows - rows.length);
    const emptyRowH = 24;
    const thH = 5 + LH(9.5) + 6;
    const rowsH = rows.reduce((s, r) => s + 10 + r.lines.length * tdLH, 0) + fillerCount * emptyRowH;

    const noteW = (x1 - x0) * 0.54;
    const noteLines = settings.note ? settings.note.split('\n').flatMap((l) => wrap(F.note, l, noteW)) : [];
    const noteH = LH(15.5) + 3 + noteLines.length * LH(11);
    const sumRowH = LH(12), grandInner = LH(19);
    const grandH = 1 + 6 + grandInner + 6 + 1;
    const topSumRows = discount > 0 ? 3 : 1;
    const sumH = topSumRows * sumRowH + (topSumRows - 1) * 2 + 2 + 4 + grandH + 4 + 2 + sumRowH + 2 + sumRowH;
    const bottomContentH = Math.max(noteH, sumH);
    const bottomH = 1.5 + 10 + bottomContentH;

    const tableTop = PT + headH + 10 + 1.5 + 6;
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

    const leftTop = PT + (headH - leftH);
    try {
      const logo = await loadImage('/logo.png');
      c.drawImage(logo, x0, leftTop + (brandRowH - 48) / 2, 48, 48);
    } catch {}

    const bx = x0 + 48 + 12;
    let by = leftTop + (brandRowH - brandH) / 2;
    text(settings.name, bx, by + nameLH / 2, F.name, INK);
    by += nameLH + 2;
    for (const t of contact) { text(t, bx, by + LH(11) / 2, F.contact, MUTED); by += LH(11); }

    // Nomor nota di kiri bawah logo & nomor telepon
    const noY = leftTop + brandRowH + 5 + noLineH / 2;
    text('No.', x0, noY, F.dt, SOFT);
    text(tx.no, x0 + tw(F.dt, 'No.') + 8, noY, F.dd, INK);

    let dy = PT + (headH - docH);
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
    drawTracked(c, 'STRUK PEMBAYARAN', titleRight, titleY, 10 * 0.2, 'right');
    dy += titleH + 5;
    const ddW = Math.max(...meta.map(([, v]) => tw(F.dd, v)));
    const dtW = Math.max(...meta.map(([k]) => tw(F.dt, k)));
    const dtX = x1 - ddW - 14 - dtW;
    for (const [k, v] of meta) {
      text(k, dtX, dy + metaH / 2, F.dt, SOFT);
      text(v, x1, dy + metaH / 2, F.dd, INK, 'right');
      dy += metaH + 1;
    }
    rule(x0, PT + headH + 10 + 0.75, x1, INK, 1.5);

    const cx5 = x1;
    const cx4 = x1 - C5;
    const cx3 = x1 - C5 - C4 - C3 / 2;
    const cx2 = x1 - C5 - C4 - C3 - C2 / 2;
    let ty = tableTop;
    const thY = ty + 5 + LH(9.5) / 2;
    c.font = F.th; c.fillStyle = MUTED;
    drawTracked(c, 'NAMA BARANG', x0, thY, 1.1, 'left');
    drawTracked(c, 'JUMLAH', cx2, thY, 1.1, 'center');
    drawTracked(c, 'SATUAN', cx3, thY, 1.1, 'center');
    drawTracked(c, 'HARGA', cx4, thY, 1.1, 'right');
    drawTracked(c, 'TOTAL', cx5, thY, 1.1, 'right');
    ty += thH;
    rule(x0, ty + 0.5, x1, RULE, 1);
    ty += 1;
    rows.forEach((r, idx) => {
      const y = ty + 5 + tdLH / 2;
      r.lines.forEach((l, li) => text(l, x0, y + li * tdLH, F.td, INK));
      text(fmtQty(r.i.qty), cx2, y, F.td, INK, 'center');
      text(r.unit, cx3, y, F.td, INK, 'center');
      text(rp(r.i.price), cx4, y, F.td, INK, 'right');
      text(rp(r.i.total), cx5, y, F.tdb, INK, 'right');
      ty += 10 + r.lines.length * tdLH;
      if (idx < rows.length - 1) rule(x0, ty - 0.5, x1, DOT, 1, [1, 2]);
    });
    // Baris pengisi spasi kosong agar tinggi struk A5 selalu penuh
    for (let f = 0; f < fillerCount; f++) {
      text(' ', x0, ty + emptyRowH / 2, F.td, INK);
      ty += emptyRowH;
    }

    rule(x0, bottomTop + 0.75, x1, INK, 1.5);
    const bcBottom = bottomTop + 1.5 + 10 + bottomContentH;

    let ny = bcBottom - noteH;
    text('Terima kasih atas kunjungan Anda', x0, ny + LH(15.5) / 2, F.thanks, INK);
    ny += LH(15.5) + 3;
    for (const l of noteLines) { text(l, x0, ny + LH(11) / 2, F.note, MUTED); ny += LH(11); }

    const sx = x1 - 260;
    let sy = bcBottom - sumH;
    const sumRow = (k, v, valColor = INK) => {
      text(k, sx, sy + sumRowH / 2, F.sum, SOFT);
      text(v, x1, sy + sumRowH / 2, F.sum, valColor, 'right');
      sy += sumRowH;
    };
    sumRow('Jumlah item', fmtQty(tx.items.reduce((s, i) => s + (Number(i.qty) || 0), 0)));
    if (discount > 0) {
      sy += 2;
      sumRow('Subtotal', rp(subtotal));
      sy += 2;
      sumRow('Potongan', `−${rp(discount)}`, DANGER);
    }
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
    cart.clear();
    if (el.buyer) el.buyer.value = '';
    if (el.discount) el.discount.value = '';
    el.cash.value = '';
    renderCart();
    closeModals();
    if (activeFeature === 'kasir' && window.innerWidth > 640) el.search.focus();
  }

  /* ---------- Penjualan (Charts & Analytics) ---------- */
  function itemProductKey(item) {
    if (item.productName) return item.productName;
    if (item.id) {
      const p = findProduct(item.id);
      if (p) return p.name;
    }
    return String(item.name || '').replace(/\u00a0/g, ' ');
  }

  async function loadAdminDashboard() {
    if (!hasFeature('pantauan')) return;
    if (!historyCache.length) {
      $('#dashStats').innerHTML = `<div class="kpi-card"><div class="kpi-label">Memuat…</div><div class="kpi-value">—</div></div>`;
    } else {
      renderAdminDashboard();
    }
    try {
      const [hData, pData] = await Promise.all([api('/api/history'), api('/api/products')]);
      historyCache = hData.history || [];
      historyCashiers = hData.cashiers || [];
      products = Array.isArray(pData.products) ? pData.products : products;
      lastSyncAt = Date.now();
      updateLowStockBadge();
      if (activeFeature === 'pantauan') renderAdminDashboard();
    } catch (err) {
      toast(err.message);
    }
  }

  function renderDashFilters() {
    $('#dashPeriod').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.period === dashPeriod);
    });
    $('#dashRange').hidden = dashPeriod !== 'range';
    $('#dashMetric').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.metric === dashMetric);
    });

    const prodNames = [...new Set([
      ...products.map((p) => p.name),
      ...historyCache.flatMap((tx) => (tx.items || []).map(itemProductKey)),
    ])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'id'));

    if (dashProduct !== 'all' && !prodNames.includes(dashProduct)) dashProduct = 'all';
    $('#dashProduct').innerHTML = `<option value="all">Semua Produk</option>` +
      prodNames.map((n) => `<option value="${esc(n)}"${n === dashProduct ? ' selected' : ''}>${esc(n)}</option>`).join('');
  }

  function renderAdminDashboard() {
    if (!hasFeature('pantauan')) return;
    renderDashFilters();

    const canManageStock = hasFeature('produk');
    const manageBtn = $('#btnDashManageStock');
    if (manageBtn) manageBtn.hidden = !canManageStock;

    const validTxs = historyCache.filter((tx) =>
      !tx.voided && inDateFilter(tx.date, dashPeriod, dashFrom, dashTo)
    );

    const matchedEntries = [];
    const matchedTxNos = new Set();
    for (const tx of validTxs) {
      for (const item of (tx.items || [])) {
        const pKey = itemProductKey(item);
        if (dashProduct !== 'all' && pKey !== dashProduct) continue;
        matchedEntries.push({
          tx,
          productName: pKey,
          unitLabel: item.unit || String(item.name || '').replace(/\u00a0/g, ' '),
          qty: Number(item.qty) || 0,
          revenue: Number(item.total) || ((Number(item.price) || 0) * (Number(item.qty) || 0)),
        });
        matchedTxNos.add(tx.no);
      }
    }

    const totalRevenue = matchedEntries.reduce((s, e) => s + e.revenue, 0);
    const totalQty = roundQty(matchedEntries.reduce((s, e) => s + e.qty, 0));
    const txCount = matchedTxNos.size;
    const avg = txCount ? totalRevenue / txCount : 0;
    const lowItems = products.filter((p) => p.stock <= LOW_STOCK);
    const outCount = lowItems.filter((p) => p.stock <= 0).length;

    const stockCardTag = canManageStock ? 'button type="button"' : 'div';
    const stockCardClose = canManageStock ? '</button>' : '</div>';
    const stockSubText = `${outCount ? `${outCount} habis · ` : ''}${lowItems.length ? (canManageStock ? 'Klik untuk kelola stok' : 'Perlu restok segera') : 'Semua stok aman'}`;

    $('#dashStats').innerHTML = `
      <div class="kpi-card accent">
        <div class="kpi-label">Total Pendapatan</div>
        <div class="kpi-value">${rp(totalRevenue)}</div>
        <div class="kpi-sub">${dashProduct === 'all' ? 'Semua produk' : esc(dashProduct)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Total Transaksi</div>
        <div class="kpi-value">${num(txCount)}</div>
        <div class="kpi-sub">${txCount ? `Rata-rata ${rp(avg)}` : 'Belum ada transaksi'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Unit Terjual</div>
        <div class="kpi-value">${fmtQtyGrouped(totalQty)}</div>
        <div class="kpi-sub">Transaksi selesai</div>
      </div>
      <${stockCardTag} class="kpi-card${canManageStock ? ' clickable' : ''}${outCount ? ' danger' : lowItems.length ? ' warn' : ''}" id="kpiStockBtn">
        <div class="kpi-label">Stok Perlu Perhatian</div>
        <div class="kpi-value">${num(lowItems.length)}</div>
        <div class="kpi-sub">${stockSubText}</div>
      ${stockCardClose}`;

    const kpiStockBtn = $('#kpiStockBtn');
    if (kpiStockBtn && canManageStock) {
      kpiStockBtn.addEventListener('click', () => {
        productStockFilter = outCount ? 'out' : lowItems.length ? 'low' : 'all';
        switchFeature('produk');
      });
    }

    renderBarChart(matchedEntries);
    renderPieChart(matchedEntries);
    renderTopProducts(matchedEntries);
    renderLowStockWatch(lowItems);
  }

  function renderBarChart(entries) {
    const box = $('#salesBarChart');
    const isSingleDay = dashPeriod === 'today' || (dashFrom && dashTo && dashFrom === dashTo);
    const metricLabel = dashMetric === 'revenue' ? 'Omzet (Rp)' : 'Unit Terjual';
    $('#barSubtitle').textContent = `${metricLabel} · ${isSingleDay ? 'Per jam' : 'Per hari'}`;

    if (!entries.length) {
      box.innerHTML = `<div class="empty">Belum ada data penjualan pada filter ini.</div>`;
      return;
    }

    const buckets = new Map();
    if (isSingleDay) {
      let minH = 23, maxH = 0;
      for (const e of entries) {
        const h = new Date(e.tx.date).getHours();
        if (h < minH) minH = h;
        if (h > maxH) maxH = h;
      }
      const startH = Math.min(minH, 8);
      const endH = Math.max(maxH, Math.min(22, startH + 10));
      for (let h = startH; h <= endH; h++) {
        const k = pad(h);
        buckets.set(k, { label: `${k}:00`, revenue: 0, qty: 0 });
      }
      for (const e of entries) {
        const k = pad(new Date(e.tx.date).getHours());
        if (!buckets.has(k)) buckets.set(k, { label: `${k}:00`, revenue: 0, qty: 0 });
        const b = buckets.get(k);
        b.revenue += e.revenue;
        b.qty += e.qty;
      }
    } else {
      const sorted = [...entries].sort((a, b) => new Date(a.tx.date) - new Date(b.tx.date));
      const firstD = dashFrom ? new Date(`${dashFrom}T00:00:00`) : new Date(sorted[0].tx.date);
      const lastD = dashTo ? new Date(`${dashTo}T00:00:00`) : new Date(sorted[sorted.length - 1].tx.date);
      const spanDays = Math.max(1, Math.round((lastD - firstD) / 86400000) + 1);
      if (spanDays <= 31) {
        for (let i = 0; i < spanDays; i++) {
          const d = new Date(firstD.getFullYear(), firstD.getMonth(), firstD.getDate() + i);
          const k = dateStr(d);
          buckets.set(k, { label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, revenue: 0, qty: 0 });
        }
      }
      for (const e of entries) {
        const d = new Date(e.tx.date);
        const k = dateStr(d);
        if (!buckets.has(k)) buckets.set(k, { label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, revenue: 0, qty: 0 });
        const b = buckets.get(k);
        b.revenue += e.revenue;
        b.qty += e.qty;
      }
    }

    const pts = [...buckets.values()];
    const vals = pts.map((p) => (dashMetric === 'revenue' ? p.revenue : p.qty));
    const maxV = Math.max(...vals, 1);

    const W = 600, H = 250, ML = 56, MR = 14, MT = 14, MB = 34;
    const plotW = W - ML - MR;
    const plotH = H - MT - MB;
    const step = plotW / pts.length;
    const barW = Math.max(8, Math.min(34, step * 0.62));
    const labelEvery = pts.length > 14 ? Math.ceil(pts.length / 10) : 1;

    const fmtAxis = (v) => {
      if (dashMetric !== 'revenue') return fmtQtyGrouped(v);
      if (v >= 1000000) return `${(v / 1000000).toFixed(1)}jt`;
      if (v >= 1000) return `${Math.round(v / 1000)}rb`;
      return String(Math.round(v));
    };

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = MT + plotH * (1 - t);
      const val = maxV * t;
      return `<line x1="${ML}" y1="${y.toFixed(1)}" x2="${W - MR}" y2="${y.toFixed(1)}" stroke="#e9e4da" stroke-dasharray="${t === 0 ? 'none' : '3 3'}" />` +
        `<text x="${ML - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#8b9089">${fmtAxis(val)}</text>`;
    }).join('');

    const bars = pts.map((p, idx) => {
      const v = dashMetric === 'revenue' ? p.revenue : p.qty;
      const h = v > 0 ? Math.max(4, (v / maxV) * plotH) : 0;
      const x = ML + idx * step + (step - barW) / 2;
      const y = MT + plotH - h;
      const cx = ML + idx * step + step / 2;
      const showLbl = idx % labelEvery === 0 || idx === pts.length - 1;
      return `
        <rect class="bar-rect" data-idx="${idx}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="5" />
        ${showLbl ? `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="#8b9089">${esc(p.label)}</text>` : ''}`;
    }).join('');

    box.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Grafik tren penjualan">
        ${gridLines}${bars}
      </svg>
      <div class="chart-tip" id="barTip"></div>`;

    const tip = $('#barTip', box);
    box.querySelectorAll('.bar-rect').forEach((rect) => {
      rect.addEventListener('mouseenter', (ev) => {
        const p = pts[Number(rect.dataset.idx)];
        tip.innerHTML = `<strong>${esc(p.label)}</strong><br/>${rp(p.revenue)} · ${fmtQtyGrouped(p.qty)} unit`;
        const bRect = box.getBoundingClientRect();
        const rRect = ev.target.getBoundingClientRect();
        tip.style.left = `${rRect.left - bRect.left + rRect.width / 2}px`;
        tip.style.top = `${Math.max(36, rRect.top - bRect.top - 8)}px`;
        tip.classList.add('show');
      });
      rect.addEventListener('mouseleave', () => tip.classList.remove('show'));
    });
  }

  function renderPieChart(entries) {
    const pieBox = $('#salesPieChart');
    const legend = $('#pieLegend');

    const groupByProduct = dashProduct === 'all';
    const distinctUnits = new Set(entries.map((e) => e.unitLabel)).size;
    const sliceBy = groupByProduct ? 'product' : (distinctUnits > 1 ? 'unit' : 'cashier');

    $('#pieSubtitle').textContent = sliceBy === 'product'
      ? 'Proporsi penjualan berdasarkan produk'
      : sliceBy === 'unit'
        ? `Proporsi satuan untuk ${dashProduct}`
        : `Proporsi kasir untuk ${dashProduct}`;

    if (!entries.length) {
      pieBox.innerHTML = `<div class="empty">Belum ada data</div>`;
      legend.innerHTML = '';
      return;
    }

    const agg = new Map();
    for (const e of entries) {
      const k = sliceBy === 'product' ? e.productName : sliceBy === 'unit' ? e.unitLabel : (e.tx.cashier || 'Kasir');
      const v = dashMetric === 'revenue' ? e.revenue : e.qty;
      agg.set(k, (agg.get(k) || 0) + v);
    }

    const sorted = [...agg.entries()].sort((a, b) => b[1] - a[1]);
    const slices = sorted.slice(0, 6).map(([label, val]) => ({ label, val }));
    if (sorted.length > 6) {
      const otherVal = sorted.slice(6).reduce((s, [, v]) => s + v, 0);
      slices.push({ label: 'Lainnya', val: otherVal });
    }

    const totalVal = slices.reduce((s, x) => s + x.val, 0) || 1;
    const R = 84, rIn = 52, cx = 100, cy = 100;

    let angle = -Math.PI / 2;
    const paths = slices.map((s, idx) => {
      const frac = s.val / totalVal;
      const color = CHART_COLORS[idx % CHART_COLORS.length];
      if (frac >= 0.9999) {
        return `<circle class="pie-slice" data-sidx="${idx}" cx="${cx}" cy="${cy}" r="${(R + rIn) / 2}" fill="none" stroke="${color}" stroke-width="${R - rIn}" />`;
      }
      const nextAngle = angle + frac * Math.PI * 2;
      const x1 = cx + R * Math.cos(angle), y1 = cy + R * Math.sin(angle);
      const x2 = cx + R * Math.cos(nextAngle), y2 = cy + R * Math.sin(nextAngle);
      const ix1 = cx + rIn * Math.cos(nextAngle), iy1 = cy + rIn * Math.sin(nextAngle);
      const ix2 = cx + rIn * Math.cos(angle), iy2 = cy + rIn * Math.sin(angle);
      const large = frac > 0.5 ? 1 : 0;
      const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${rIn} ${rIn} 0 ${large} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)} Z`;
      angle = nextAngle;
      return `<path class="pie-slice" data-sidx="${idx}" d="${d}" fill="${color}" />`;
    }).join('');

    const centerVal = dashMetric === 'revenue' ? rp(totalVal) : `${fmtQtyGrouped(totalVal)} unit`;
    pieBox.innerHTML = `
      <svg viewBox="0 0 200 200" role="img" aria-label="Diagram lingkaran penjualan">${paths}</svg>
      <div class="pie-center">
        <span class="pie-center-label">${dashMetric === 'revenue' ? 'Total' : 'Terjual'}</span>
        <span class="pie-center-val" id="pieCenterVal">${centerVal}</span>
      </div>`;

    legend.innerHTML = slices.map((s, idx) => {
      const pct = Math.round((s.val / totalVal) * 100);
      const color = CHART_COLORS[idx % CHART_COLORS.length];
      const disp = dashMetric === 'revenue' ? rp(s.val) : `${fmtQtyGrouped(s.val)} unit`;
      return `
        <div class="leg-item" data-sidx="${idx}">
          <span class="leg-dot" style="background:${color}"></span>
          <span class="leg-name" title="${esc(s.label)}">${esc(s.label)}</span>
          <span class="leg-val"><strong>${disp}</strong><span>(${pct}%)</span></span>
        </div>`;
    }).join('');

    const centerValEl = $('#pieCenterVal', pieBox);
    const centerLabelEl = $('.pie-center-label', pieBox);
    const highlight = (idx) => {
      const s = slices[idx];
      if (!s) return;
      pieBox.querySelectorAll('.pie-slice').forEach((elS) => elS.classList.toggle('hot', Number(elS.dataset.sidx) === idx));
      centerLabelEl.textContent = `${Math.round((s.val / totalVal) * 100)}%`;
      centerValEl.textContent = dashMetric === 'revenue' ? rp(s.val) : `${fmtQtyGrouped(s.val)} unit`;
    };
    const clearHighlight = () => {
      pieBox.querySelectorAll('.pie-slice').forEach((elS) => elS.classList.remove('hot'));
      centerLabelEl.textContent = dashMetric === 'revenue' ? 'Total' : 'Terjual';
      centerValEl.textContent = centerVal;
    };
    pieBox.querySelectorAll('.pie-slice').forEach((elS) => {
      elS.addEventListener('mouseenter', () => highlight(Number(elS.dataset.sidx)));
      elS.addEventListener('mouseleave', clearHighlight);
    });
    legend.querySelectorAll('.leg-item').forEach((row) => {
      row.addEventListener('mouseenter', () => highlight(Number(row.dataset.sidx)));
      row.addEventListener('mouseleave', clearHighlight);
    });
  }

  function renderTopProducts(entries) {
    const elTop = $('#topProductsList');
    if (!entries.length) {
      elTop.innerHTML = `<div class="empty">Belum ada produk terjual pada periode ini.</div>`;
      return;
    }
    const map = new Map();
    for (const e of entries) {
      const cur = map.get(e.productName) || { name: e.productName, qty: 0, revenue: 0 };
      cur.qty += e.qty;
      cur.revenue += e.revenue;
      map.set(e.productName, cur);
    }
    const top = [...map.values()].sort((a, b) => (dashMetric === 'revenue' ? b.revenue - a.revenue : b.qty - a.qty)).slice(0, 5);
    const maxV = Math.max(...top.map((t) => (dashMetric === 'revenue' ? t.revenue : t.qty)), 1);
    elTop.innerHTML = top.map((t) => {
      const pct = Math.max(4, Math.round(((dashMetric === 'revenue' ? t.revenue : t.qty) / maxV) * 100));
      return `
        <div class="rank-item">
          <div class="rank-top">
            <span class="rank-name">${esc(t.name)}</span>
            <span class="rank-meta">${fmtQtyGrouped(t.qty)} unit · <strong>${rp(t.revenue)}</strong></span>
          </div>
          <div class="rank-bar"><span style="width:${pct}%"></span></div>
        </div>`;
    }).join('');
  }

  function renderLowStockWatch(lowItems) {
    const elWatch = $('#lowStockList');
    if (!lowItems.length) {
      elWatch.innerHTML = `<div class="empty">Semua stok produk dalam kondisi aman (> ${LOW_STOCK}).</div>`;
      return;
    }
    const sorted = [...lowItems].sort((a, b) => a.stock - b.stock).slice(0, 6);
    elWatch.innerHTML = sorted.map((p) => {
      const st = stockState(p.stock);
      const baseU = getBaseUnit(p);
      return `
        <div class="watch-row">
          <div>
            <div class="watch-name">${esc(p.name)}</div>
            <div class="watch-sub">${esc(p.category)}${baseU.unit ? ` · satuan dasar: ${esc(baseU.unit)}` : ''}</div>
          </div>
          <span class="pill ${st === 'out' ? 'fail' : 'warn'}">${st === 'out' ? 'Habis' : `Sisa ${fmtQty(p.stock)}`}</span>
        </div>`;
    }).join('');
  }

  /* ---------- Pembelian (Multi-Item per Faktur, Otomatis Masuk ke Pengelolaan Produk) ---------- */
  function populatePurchaseDatalists() {
    const prodList = $('#purchaseProductList');
    if (prodList) {
      prodList.innerHTML = [...products]
        .sort((a, b) => a.name.localeCompare(b.name, 'id'))
        .map((p) => `<option value="${esc(p.name)}">${esc(p.category)} · Stok ${fmtQty(p.stock)} ${esc(p.unit || '')}</option>`)
        .join('');
    }
    const supList = $('#supplierList');
    if (supList) {
      supList.innerHTML = purchaseSuppliers.map((s) => `<option value="${esc(s)}">`).join('');
    }
    const catList = $('#catList');
    if (catList) {
      catList.innerHTML = [...new Set(products.map((p) => p.category))].map((c) => `<option value="${esc(c)}">`).join('');
    }
  }

  function updatePurchaseRowMeta() {
    const rows = [...$('#purchaseItems').querySelectorAll('.pitem-card')];
    rows.forEach((row, idx) => {
      const numEl = $('.pitem-num', row);
      if (numEl) numEl.textContent = `Item #${idx + 1}`;
      const delBtn = $('[data-pitem-del]', row);
      if (delBtn) delBtn.disabled = rows.length <= 1;
    });
    updatePurchaseDraftSummary();
  }

  function updatePurchaseDraftSummary() {
    const box = $('#purchaseDraftSummary');
    if (!box) return;
    const rows = [...$('#purchaseItems').querySelectorAll('.pitem-card')];
    const totalCost = rows.reduce((s, r) => s + digits($('[data-pf="cost"]', r)?.value || ''), 0);
    box.innerHTML = `${rows.length} item · Total biaya <strong>${rp(totalCost)}</strong>`;
  }

  function addPurchaseItemRow({ focus = false } = {}) {
    const container = $('#purchaseItems');
    if (!container) return null;
    const row = document.createElement('div');
    row.className = 'pitem-card';
    row.innerHTML = `
      <div class="pitem-head">
        <div class="pitem-head-left">
          <span class="pitem-num">Item</span>
          <span class="pitem-status" data-pitem-status hidden></span>
        </div>
        <button type="button" class="del" data-pitem-del title="Hapus item" aria-label="Hapus item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="pitem-grid">
        <label class="field pitem-name">
          <span class="label">Nama barang</span>
          <input class="input" data-pf="name" list="purchaseProductList" placeholder="Pilih produk ada atau ketik baru…" required />
        </label>
        <label class="field" data-punit-text-wrap>
          <span class="label">Satuan</span>
          <input class="input" data-pf="unit" placeholder="Mis. Pcs, Kg, Dus" />
        </label>
        <label class="field" data-punit-select-wrap hidden>
          <span class="label">Satuan produk</span>
          <select class="input" data-pf="unitId" aria-label="Pilih satuan produk"></select>
        </label>
        <label class="field">
          <span class="label">Kategori</span>
          <input class="input" data-pf="category" list="catList" placeholder="Kategori" required />
        </label>
        <label class="field">
          <span class="label">Stok masuk</span>
          <input class="input" data-pf="stock" inputmode="decimal" placeholder="Mis. 10 / 2.5" required />
        </label>
        <label class="field">
          <span class="label">Biaya beli (Rp)</span>
          <input class="input" data-pf="cost" inputmode="numeric" placeholder="Biaya item" required />
        </label>
      </div>`;
    container.appendChild(row);
    updatePurchaseRowMeta();
    if (focus) $('[data-pf="name"]', row)?.focus();
    return row;
  }

  function ensurePurchaseItemRow() {
    const container = $('#purchaseItems');
    if (container && !container.querySelector('.pitem-card')) {
      addPurchaseItemRow();
    }
  }

  function resetPurchaseForm() {
    const form = $('#purchaseForm');
    if (form) form.reset();
    const container = $('#purchaseItems');
    if (container) {
      container.innerHTML = '';
      addPurchaseItemRow();
    }
  }

  function syncPurchaseRowStockMode(row) {
    if (!row) return;
    const stockInp = $('[data-pf="stock"]', row);
    const sel = $('[data-pf="unitId"]', row);
    let combined = false;
    if (row.dataset.matchedPid && sel) {
      const prod = findProduct(row.dataset.matchedPid);
      if (prod) {
        const u = getUnits(prod).find((x) => x.id === sel.value);
        combined = isCombinedUnit(u);
      }
    }
    if (combined) {
      row.dataset.intOnly = '1';
      if (stockInp) {
        stockInp.setAttribute('inputmode', 'numeric');
        stockInp.placeholder = 'Bulat (mis. 5)';
        if (stockInp.value) stockInp.value = sanitizeIntInput(stockInp.value);
      }
    } else {
      delete row.dataset.intOnly;
      if (stockInp) {
        stockInp.setAttribute('inputmode', 'decimal');
        stockInp.placeholder = 'Mis. 10 / 2.5';
      }
    }
  }

  function syncPurchaseRowMatch(row) {
    if (!row) return;
    const nameInp = $('[data-pf="name"]', row);
    const catInp = $('[data-pf="category"]', row);
    const textWrap = $('[data-punit-text-wrap]', row);
    const selWrap = $('[data-punit-select-wrap]', row);
    const sel = $('[data-pf="unitId"]', row);
    const statusEl = $('[data-pitem-status]', row);

    const rawName = (nameInp?.value || '').trim();
    const prevMatchedId = row.dataset.matchedPid || '';
    const hit = rawName
      ? products.find((p) => p.name.trim().toLowerCase() === rawName.toLowerCase()) || null
      : null;

    if (!rawName) {
      delete row.dataset.matchedPid;
      if (statusEl) { statusEl.hidden = true; statusEl.className = 'pitem-status'; statusEl.textContent = ''; }
      if (textWrap) textWrap.hidden = false;
      if (selWrap) selWrap.hidden = true;
      syncPurchaseRowStockMode(row);
      return;
    }

    if (hit) {
      const units = getUnits(hit);
      const baseU = getBaseUnit(hit);
      row.dataset.matchedPid = hit.id;
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'pill info pitem-status';
        statusEl.textContent = `Produk ada · Stok ${fmtQty(hit.stock)} ${baseU.unit || ''}`.trim();
      }
      if (textWrap) textWrap.hidden = true;
      if (selWrap) selWrap.hidden = false;

      if (prevMatchedId !== hit.id && sel) {
        sel.innerHTML = units.map((u) => {
          const convTxt = u.conversion > 1 ? ` (isi ${u.conversion} × ${baseU.unit || 'dasar'})` : ' (dasar)';
          return `<option value="${esc(u.id)}">${esc(u.unit || 'Satuan')}${esc(convTxt)}</option>`;
        }).join('');
        if (catInp) catInp.value = hit.category || 'Lainnya';
      }
    } else {
      delete row.dataset.matchedPid;
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'pill ok pitem-status';
        statusEl.textContent = 'Produk baru';
      }
      if (textWrap) textWrap.hidden = false;
      if (selWrap) selWrap.hidden = true;
    }
    syncPurchaseRowStockMode(row);
  }

  function syncAllPurchaseRowMatches() {
    const container = $('#purchaseItems');
    if (!container) return;
    container.querySelectorAll('.pitem-card').forEach(syncPurchaseRowMatch);
  }

  function filteredPurchases() {
    if (!hasFeature('pembelian')) return [];
    const q = purchaseQuery.trim().toLowerCase();
    return purchasesCache.filter((pb) => {
      if (purchaseSupplier !== 'all' && (pb.supplier || '').toLowerCase() !== purchaseSupplier.toLowerCase()) return false;
      if (!inDateFilter(pb.created_at, purchasePeriod, purchaseFrom, purchaseTo)) return false;
      if (q) {
        const hay = `${pb.invoice_no || ''} ${pb.product_name} ${pb.supplier} ${pb.category} ${pb.unit} ${pb.buyer_name} ${pb.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderPurchaseFilters() {
    $('#purchasePeriod').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.period === purchasePeriod);
    });
    $('#purchaseRange').hidden = purchasePeriod !== 'range';
    const sel = $('#purchaseSupplier');
    if (purchaseSupplier !== 'all' && !purchaseSuppliers.some((s) => s.toLowerCase() === purchaseSupplier.toLowerCase())) {
      purchaseSupplier = 'all';
    }
    sel.innerHTML = `<option value="all">Semua Supplier</option>` +
      purchaseSuppliers.map((s) => `<option value="${esc(s)}"${s.toLowerCase() === purchaseSupplier.toLowerCase() ? ' selected' : ''}>${esc(s)}</option>`).join('');
  }

  function renderPurchases() {
    if (!hasFeature('pembelian')) return;
    renderPurchaseFilters();
    const list = filteredPurchases();
    const totalCost = list.reduce((s, p) => s + (Number(p.cost) || 0), 0);
    const totalBase = roundQty(list.reduce((s, p) => s + (Number(p.added_base_stock) || 0), 0));
    const newCount = list.filter((p) => p.is_new_product).length;

    // Kelompokkan item pembelian per nota/faktur (batch_id)
    const groups = [];
    const byBatch = new Map();
    for (const pb of list) {
      const key = pb.batch_id || pb.id;
      let g = byBatch.get(key);
      if (!g) {
        g = {
          key,
          invoiceNo: pb.invoice_no || '',
          supplier: pb.supplier || '',
          createdAt: pb.created_at,
          buyerName: pb.buyer_name || '',
          note: pb.note || '',
          totalCost: 0,
          items: [],
        };
        byBatch.set(key, g);
        groups.push(g);
      }
      g.items.push(pb);
      g.totalCost += Number(pb.cost) || 0;
    }

    $('#purchaseStats').innerHTML = `
      <div class="stat">
        <div class="stat-label">Total Nota Pembelian</div>
        <div class="stat-value">${num(groups.length)}</div>
        <div class="stat-sub">${num(list.length)} item${newCount ? ` · ${num(newCount)} produk baru` : ''}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Total Biaya Beli</div>
        <div class="stat-value">${rp(totalCost)}</div>
        <div class="stat-sub">Pengeluaran kulakan</div>
      </div>
      <div class="stat">
        <div class="stat-label">Stok Masuk</div>
        <div class="stat-value">${fmtQtyGrouped(totalBase)}</div>
        <div class="stat-sub">Dalam satuan dasar</div>
      </div>`;

    const container = $('#purchaseList');
    if (!groups.length) {
      container.innerHTML = `<div class="empty">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 3h4l2.4 12.2a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/></svg>
        Belum ada catatan pembelian pada filter ini</div>`;
      return;
    }

    container.innerHTML = groups.map((g) => `
      <div class="hrow">
        <div>
          <div class="hrow-top">
            ${g.invoiceNo ? `<span class="hrow-no">${esc(g.invoiceNo)}</span>` : '<span class="pill neutral">Tanpa No. Faktur</span>'}
            <span class="lrow-user">${esc(g.supplier)}</span>
            <span class="pill neutral">${g.items.length} item</span>
            <span class="hrow-meta">${fmtDateTime(g.createdAt)}${g.buyerName ? ` · Oleh: ${esc(g.buyerName)}` : ''}</span>
          </div>
          ${g.note ? `<div class="lrow-meta">Catatan: ${esc(g.note)}</div>` : ''}
          <div class="pbatch-items">
            ${g.items.map((pb) => {
              const convInfo = pb.conversion > 1 ? ` (+${fmtQty(pb.added_base_stock)} dasar)` : '';
              return `
                <div class="pbatch-item">
                  <div class="pbatch-item-left">
                    <span class="pill ${pb.is_new_product ? 'ok' : 'info'}">${pb.is_new_product ? 'Baru' : 'Restok'}</span>
                    <strong>${esc(pb.product_name)}</strong>
                    <span>+${fmtQty(pb.qty)} ${esc(pb.unit || 'satuan')}${esc(convInfo)}</span>
                    <span class="muted">· ${esc(pb.category)}${pb.sell_price > 0 ? ` · Jual ${rp(pb.sell_price)}` : ''}</span>
                  </div>
                  <span class="pbatch-item-cost">${rp(pb.cost)}</span>
                </div>`;
            }).join('')}
          </div>
        </div>
        <div class="hrow-right">
          <div class="hrow-total">${rp(g.totalCost)}</div>
          <span class="muted">Total nota</span>
        </div>
      </div>`).join('');
  }

  async function loadAndRenderPurchases() {
    if (!hasFeature('pembelian')) return;
    if (!purchasesCache.length) {
      $('#purchaseList').innerHTML = `<div class="empty">Memuat riwayat pembelian…</div>`;
    } else {
      renderPurchases();
    }
    try {
      const data = await api('/api/purchases');
      purchasesCache = data.purchases || [];
      purchaseSuppliers = data.suppliers || [];
      if (Array.isArray(data.products)) {
        products = data.products;
        lastSyncAt = Date.now();
        updateLowStockBadge();
      }
      populatePurchaseDatalists();
      syncAllPurchaseRowMatches();
      if (activeFeature === 'pembelian') renderPurchases();
    } catch (err) {
      $('#purchaseList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  function exportPurchases(format) {
    if (!hasFeature('pembelian')) return;
    closeExportMenu();
    const list = filteredPurchases();
    if (!list.length) return toast('Tidak ada data pembelian untuk diekspor');

    const headers = ['Tanggal', 'No. Faktur / Nota', 'Supplier', 'Nama Barang', 'Kategori', 'Jumlah', 'Satuan', 'Stok Dasar Masuk', 'Harga Jual', 'Biaya Beli', 'Tipe', 'Petugas', 'Catatan'];
    const rows = list.map((pb) => [
      fmtDateTime(pb.created_at),
      pb.invoice_no || '',
      pb.supplier || '',
      pb.product_name || '',
      pb.category || '',
      roundQty(pb.qty),
      pb.unit || '',
      roundQty(pb.added_base_stock),
      Math.round(Number(pb.sell_price) || 0),
      Math.round(Number(pb.cost) || 0),
      pb.is_new_product ? 'Produk Baru' : 'Tambah Stok',
      pb.buyer_name || '',
      pb.note || '',
    ]);

    const d = new Date();
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    let blob;
    let filename;
    if (format === 'xlsx') {
      blob = buildXlsxBlob(headers, rows, 'Riwayat Pembelian');
      filename = `Riwayat-Pembelian-${stamp}.xlsx`;
    } else {
      const csvVal = (v) => (typeof v === 'number' ? String(v) : `"${String(v ?? '').replace(/"/g, '""')}"`);
      const csv = '\uFEFF' + [headers.map(csvVal).join(','), ...rows.map((r) => r.map(csvVal).join(','))].join('\r\n');
      blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      filename = `Riwayat-Pembelian-${stamp}.csv`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast(`Data pembelian ${format.toUpperCase()} diunduh`);
  }

  /* ---------- Riwayat Transaksi ---------- */
  function filteredHistory() {
    if (!hasFeature('riwayat')) return [];
    const q = historyQuery.trim().toLowerCase();
    return historyCache.filter((tx) => {
      if (historyCashier !== 'all') {
        if ((tx.cashier || '').toLowerCase() !== historyCashier.toLowerCase()) return false;
      }
      if (!inDateFilter(tx.date, historyPeriod, historyFrom, historyTo)) return false;
      if (q) {
        const hay = `${tx.no} ${tx.cashier || ''} ${tx.buyer || ''} ${(tx.items || []).map((i) => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderHistoryFilters() {
    $('#historyPeriod').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.period === historyPeriod);
    });
    $('#historyRange').hidden = historyPeriod !== 'range';

    const sel = $('#historyCashier');
    sel.hidden = false;
    if (historyCashier !== 'all' && !historyCashiers.some((n) => n.toLowerCase() === historyCashier.toLowerCase())) {
      historyCashier = 'all';
    }
    sel.innerHTML = `<option value="all">Semua Kasir</option>` +
      historyCashiers.map((n) => `<option value="${esc(n)}"${n.toLowerCase() === historyCashier.toLowerCase() ? ' selected' : ''}>${esc(n)}</option>`).join('');
  }

  function renderHistory() {
    if (!hasFeature('riwayat')) return;
    renderHistoryFilters();
    const list = filteredHistory();
    const valid = list.filter((tx) => !tx.voided);
    const voidCount = list.length - valid.length;
    const revenue = valid.reduce((s, tx) => s + tx.total, 0);
    const itemsSold = roundQty(valid.reduce((s, tx) => s + (tx.items || []).reduce((a, i) => a + (Number(i.qty) || 0), 0), 0));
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
        <div class="stat-value">${fmtQtyGrouped(itemsSold)}</div>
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
      const qtyTotal = roundQty((tx.items || []).reduce((s, i) => s + (Number(i.qty) || 0), 0));
      const preview = (tx.items || []).slice(0, 3).map((i) => `${i.name} ×${fmtQty(i.qty)}`).join(', ');
      const extra = (tx.items || []).length > 3 ? `, +${tx.items.length - 3} lainnya` : '';
      return `
        <div class="hrow${tx.voided ? ' voided' : ''}" data-no="${esc(tx.no)}">
          <div>
            <div class="hrow-top">
              <span class="hrow-no">${esc(tx.no)}</span>
              ${tx.voided ? '<span class="pill void">Dibatalkan</span>' : ''}
              <span class="hrow-meta">${fmtDateTime(tx.date)}${tx.buyer ? ` · Pembeli: ${esc(tx.buyer)}` : ''}${tx.cashier ? ` · Kasir: ${esc(tx.cashier)}` : ''}${tx.discount > 0 ? ` · Potongan: ${rp(tx.discount)}` : ''}</span>
            </div>
            <div class="hrow-items">${fmtQty(qtyTotal)} item · ${esc(preview)}${esc(extra)}</div>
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
    if (!hasFeature('riwayat')) return;
    if (!historyCache.length) {
      $('#historyList').innerHTML = `<div class="empty">Memuat riwayat transaksi…</div>`;
    } else {
      renderHistory();
    }
    try {
      const data = await api('/api/history');
      historyCache = data.history || [];
      historyCashiers = data.cashiers || [];
      if (activeFeature === 'riwayat') renderHistory();
    } catch (err) {
      $('#historyList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  async function voidTransaction(no) {
    if (!hasFeature('riwayat')) return;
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

  /* ---------- Export Data (CSV & XLSX) ---------- */
  function buildExportDataset() {
    const valid = filteredHistory().filter((tx) => !tx.voided);
    const headers = ['No. Struk', 'Tanggal', 'Pembeli', 'Kasir', 'Nama Barang', 'Jumlah', 'Harga Satuan', 'Total', 'Potongan', 'Tunai', 'Kembalian'];
    const rows = [];

    for (const tx of valid) {
      const items = tx.items || [];
      let remDiscount = Math.max(0, Math.round(Number(tx.discount) || 0));
      let remCash = Math.round(Number(tx.cash) || 0);
      items.forEach((item, idx) => {
        const isLast = idx === items.length - 1;
        const qty = roundQty(Number(item.qty) || 0);
        const unitPrice = Math.round(Number(item.price) || 0);
        const lineTotal = Math.round(Number(item.total) || (unitPrice * qty));
        const rowDiscount = isLast ? remDiscount : Math.min(remDiscount, lineTotal);
        remDiscount = Math.max(0, remDiscount - rowDiscount);
        const netLine = Math.max(0, lineTotal - rowDiscount);
        const rowCash = isLast ? remCash : Math.min(remCash, netLine);
        const rowChange = isLast ? Math.max(0, remCash - netLine) : 0;
        remCash = Math.max(0, remCash - rowCash);

        const cleanName = String(item.name || '').replace(/\u00a0/g, ' ').trim();
        rows.push([
          tx.no,
          fmtDateTime(tx.date),
          tx.buyer || '',
          tx.cashier || '',
          cleanName,
          qty,
          unitPrice,
          lineTotal,
          rowDiscount,
          rowCash,
          rowChange,
        ]);
      });
    }
    return { headers, rows };
  }

  function closeExportMenu() {
    for (const [mId, bId] of [['#exportMenu', '#btnExportData'], ['#purchaseExportMenu', '#btnExportPurchases']]) {
      const menu = $(mId);
      const btn = $(bId);
      if (menu) menu.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }

  function exportHistory(format) {
    if (!hasFeature('riwayat')) return;
    closeExportMenu();
    const { headers, rows } = buildExportDataset();
    if (!rows.length) return toast('Tidak ada transaksi selesai untuk diekspor');

    const d = new Date();
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    let blob;
    let filename;

    if (format === 'xlsx') {
      blob = buildXlsxBlob(headers, rows, 'Riwayat Transaksi');
      filename = `Riwayat-Transaksi-${stamp}.xlsx`;
    } else {
      const csvVal = (v) => (typeof v === 'number' ? String(v) : `"${String(v ?? '').replace(/"/g, '""')}"`);
      const csv = '\uFEFF' + [headers.map(csvVal).join(','), ...rows.map((r) => r.map(csvVal).join(','))].join('\r\n');
      blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      filename = `Riwayat-Transaksi-${stamp}.csv`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast(`Data ${format.toUpperCase()} diunduh`);
  }

  /* ---------- Pengelolaan Produk & Satuan Terhubung ---------- */
  function renderProductFilterCounts() {
    const nopriceCount = products.filter((p) => hasUnpricedUnit(p)).length;
    const lowCount = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK).length;
    const outCount = products.filter((p) => p.stock <= 0).length;
    const map = {
      all: `Semua (${products.length})`,
      noprice: `Belum Berharga (${nopriceCount})`,
      low: `Stok Menipis (${lowCount})`,
      out: `Habis (${outCount})`,
    };
    $('#productStockFilter').querySelectorAll('.chip').forEach((c) => {
      c.textContent = map[c.dataset.sf];
      c.classList.toggle('active', c.dataset.sf === productStockFilter);
    });
    const note = $('#productSummaryNote');
    if (note) {
      note.textContent = `Total ${num(products.length)} produk${nopriceCount ? ` · ${num(nopriceCount)} perlu diisi harganya` : ' · semua harga lengkap'}`;
    }
  }

  function renderProductList() {
    if (!hasFeature('produk')) return;
    renderProductFilterCounts();
    $('#catList').innerHTML = [...new Set(products.map((p) => p.category))].map((c) => `<option value="${esc(c)}">`).join('');

    const q = productSearchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (productStockFilter === 'noprice' && !hasUnpricedUnit(p)) return false;
      if (productStockFilter === 'low' && !(p.stock > 0 && p.stock <= LOW_STOCK)) return false;
      if (productStockFilter === 'out' && p.stock > 0) return false;
      if (q) {
        const ustr = getUnits(p).map((u) => u.unit).join(' ');
        if (!`${p.name} ${ustr} ${p.category}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    list = sortProducts(list, productSortBy, productSortDir);

    if (!list.length) {
      $('#plist').innerHTML = `<div class="empty">Tidak ada produk yang cocok dengan filter ini.</div>`;
      return;
    }

    $('#plist').innerHTML = `
      <div class="prow head"><span>Nama barang</span><span>Satuan dasar</span><span>Kategori</span><span>Harga</span><span>Stok</span><span>Satuan lain</span><span></span></div>
      ${list.map((p) => {
        const st = stockState(p.stock);
        const baseU = getBaseUnit(p);
        const extraUnits = getUnits(p).filter((u) => !u.is_base);
        const showAddForm = addingUnitForProduct === p.id;
        return `
        <div class="pblock" data-pid="${esc(p.id)}">
          <div class="prow" data-id="${esc(p.id)}">
            <input data-f="name" value="${esc(p.name)}" aria-label="Nama barang" />
            <input data-f="unit" value="${esc(p.unit)}" aria-label="Satuan dasar" />
            <input data-f="category" list="catList" value="${esc(p.category)}" aria-label="Kategori" />
            <input data-f="price" class="${p.price <= 0 ? 'price-unset' : ''}" inputmode="numeric" value="${p.price > 0 ? num(p.price) : ''}" placeholder="Isi harga" aria-label="Harga" />
            <div class="stock-cell${st !== 'ok' ? ' ' + st : ''}">
              <input data-f="stock" inputmode="decimal" value="${fmtStockInput(p.stock)}" aria-label="Stok dasar" />
              <button type="button" class="restock" data-pact="restock" title="Tambah stok dasar (restok)" aria-label="Tambah stok">+</button>
            </div>
            <button type="button" class="btn-add-unit" data-pact="toggle-add-unit" title="Tambah satuan terhubung (mis. kardus)">+ Satuan</button>
            <button type="button" class="del" title="Hapus produk" aria-label="Hapus produk">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
            </button>
          </div>
          ${extraUnits.map((u) => {
            const combined = isCombinedUnit(u);
            const uStock = combined ? floorWhole(u.stock) : roundQty(u.stock);
            const ust = stockState(uStock);
            return `
            <div class="unit-subrow" data-pid="${esc(p.id)}" data-uid="${esc(u.id)}">
              <span class="unit-branch" aria-hidden="true">↳</span>
              <input data-ufield="unit" value="${esc(u.unit)}" placeholder="Nama satuan" aria-label="Nama satuan tambahan" />
              <div class="conv-cell">
                <span>Isi</span>
                <input data-ufield="conversion" inputmode="numeric" value="${u.conversion}" aria-label="Isi per satuan" />
                <span>× ${esc(baseU.unit || 'dasar')}</span>
              </div>
              <input data-ufield="price" class="${u.price <= 0 ? 'price-unset' : ''}" inputmode="numeric" value="${u.price > 0 ? num(u.price) : ''}" placeholder="Isi harga" aria-label="Harga satuan tambahan" />
              <div class="stock-cell${ust !== 'ok' ? ' ' + ust : ''}">
                <input data-ufield="stock" inputmode="${combined ? 'numeric' : 'decimal'}" value="${combined ? String(uStock) : fmtStockInput(uStock)}" title="${combined ? 'Jumlah satuan gabungan utuh (sisa eceran tetap dipertahankan saat diubah)' : 'Stok satuan tambahan'}" aria-label="Stok satuan tambahan" />
                <button type="button" class="restock" data-pact="restock-unit" title="Tambah stok dalam satuan ${esc(u.unit)}" aria-label="Tambah stok satuan">+</button>
              </div>
              <button type="button" class="del" data-pact="del-unit" title="Hapus satuan ${esc(u.unit)}" aria-label="Hapus satuan">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>`;
          }).join('')}
          ${showAddForm ? `
            <form class="add-unit-form" data-pid="${esc(p.id)}" autocomplete="off">
              <input name="unit" placeholder="Satuan (mis. Dus)" required />
              <input name="conversion" inputmode="numeric" placeholder="Isi (× ${esc(baseU.unit || 'satuan dasar')})" required />
              <input name="price" inputmode="numeric" placeholder="Harga (opsional)" />
              <button type="submit" class="btn primary sm">Simpan</button>
              <button type="button" class="btn ghost sm" data-pact="cancel-add-unit">Batal</button>
            </form>` : ''}
        </div>`;
      }).join('')}`;
  }

  /* ---------- Pengguna & Pengaturan Akses Fitur (Khusus Admin) ---------- */
  function renderAddUserFeatureChecks() {
    const box = $('#addUserFeatures');
    if (!box) return;
    box.innerHTML = FEATURES.map((f) => {
      if (!f.assignable) {
        return `<label class="perm-pill is-locked admin-only-locked" title="Fitur ${esc(f.label)} dikunci khusus untuk akun Admin">
          <input type="checkbox" disabled />
          ${LOCK_SVG}
          <span>${esc(f.label)}</span>
        </label>`;
      }
      const isDef = Boolean(f.defaultChecked);
      return `<label class="perm-pill${isDef ? ' is-checked' : ''}">
        <input type="checkbox" name="addFeature" value="${esc(f.key)}"${isDef ? ' checked' : ''} />
        <span>${esc(f.label)}</span>
      </label>`;
    }).join('');
  }

  async function loadAndRenderUsers() {
    if (!hasFeature('pengguna')) return;
    if (!users.length) {
      $('#userList').innerHTML = `<div class="empty">Memuat daftar pengguna…</div>`;
    }
    try {
      const data = await api('/api/users');
      users = data.users || [];
      if (activeFeature === 'pengguna') renderUserList();
    } catch (err) {
      $('#userList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  async function changeUserPassword(u, input) {
    if (!hasFeature('pengguna') || !u || !input || isLockedAdminUser(u)) return;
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
      loadAndRenderLogs();
    } catch (err) {
      if (saveBtn) saveBtn.disabled = !input.value;
      toast(err.message);
    }
  }

  function renderUserList() {
    if (!hasFeature('pengguna')) return;
    if (!users.length) {
      $('#userList').innerHTML = `<div class="empty">Belum ada pengguna terdaftar.</div>`;
      return;
    }
    $('#userList').innerHTML = users.map((u) => {
      const locked = isLockedAdminUser(u);
      const activeSet = new Set(userFeatures(u));
      const permHtml = FEATURES.map((f) => {
        if (locked) {
          return `<label class="perm-pill is-locked locked-on" title="Akun Admin utama memiliki semua fitur dan tidak dapat diubah">
            <input type="checkbox" checked disabled />
            ${LOCK_SVG}
            <span>${esc(f.label)}</span>
          </label>`;
        }
        if (!f.assignable) {
          return `<label class="perm-pill is-locked admin-only-locked" title="Fitur ${esc(f.label)} dikunci khusus untuk akun Admin">
            <input type="checkbox" disabled />
            ${LOCK_SVG}
            <span>${esc(f.label)}</span>
          </label>`;
        }
        const checked = activeSet.has(f.key);
        return `<label class="perm-pill${checked ? ' is-checked' : ''}">
          <input type="checkbox" data-perm="${esc(f.key)}"${checked ? ' checked' : ''} />
          <span>${esc(f.label)}</span>
        </label>`;
      }).join('');

      if (locked) {
        return `
        <div class="user-card locked-admin" data-uid="${esc(u.id)}">
          <div class="user-card-top">
            <div class="user-admin-meta">
              <span class="avatar">${esc(initials(u.name || u.username).slice(0, 1) || 'A')}</span>
              <div>
                <div class="user-admin-title">
                  <strong>${esc(u.name)}</strong>
                  <span class="lrow-uname">@${esc(u.username)}</span>
                  <span class="pill self">Admin Utama</span>
                  <span class="pill neutral">${LOCK_SVG} Terkunci</span>
                </div>
                <p class="muted">Memiliki akses penuh ke seluruh fitur dan tidak dapat diubah atau dihapus.</p>
              </div>
            </div>
          </div>
          <div class="user-card-perms">
            <span class="perm-title">Akses fitur:</span>
            <div class="perm-checks">${permHtml}</div>
          </div>
        </div>`;
      }

      return `
      <div class="user-card" data-uid="${esc(u.id)}">
        <div class="user-card-top">
          <span class="avatar">${esc(initials(u.name || u.username).slice(0, 1) || 'U')}</span>
          <label class="user-field">
            <span class="user-field-lbl">Nama lengkap</span>
            <input data-uf="name" value="${esc(u.name)}" aria-label="Nama lengkap" />
          </label>
          <label class="user-field">
            <span class="user-field-lbl">Nama pengguna</span>
            <input data-uf="username" value="${esc(u.username)}" aria-label="Nama pengguna" />
          </label>
          <div class="user-field user-pw-field">
            <span class="user-field-lbl">Ganti kata sandi</span>
            <div class="pw-cell">
              <input data-uf="password" type="password" placeholder="Sandi baru (min. 4)" autocomplete="new-password" aria-label="Kata sandi baru" />
              <button type="button" class="pw-save" data-uact="save-pw" title="Simpan kata sandi baru" disabled>Ubah</button>
            </div>
          </div>
          <button type="button" class="del" title="Hapus pengguna" aria-label="Hapus pengguna">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
          </button>
        </div>
        <div class="user-card-perms">
          <span class="perm-title">Akses fitur:</span>
          <div class="perm-checks">${permHtml}</div>
        </div>
      </div>`;
    }).join('');
  }

  /* ---------- Log Aktivitas Terpadu (Di bawah fitur Pengguna) ---------- */
  const LOG_BADGE_MAP = {
    login_success: { cls: 'ok', text: 'Login Berhasil' },
    login_failed: { cls: 'fail', text: 'Login Gagal' },
    logout: { cls: 'neutral', text: 'Logout' },
    product_create: { cls: 'ok', text: 'Tambah Produk' },
    product_update: { cls: 'info', text: 'Ubah Produk' },
    product_restock: { cls: 'warn', text: 'Restok' },
    product_delete: { cls: 'fail', text: 'Hapus Produk' },
    product_reset: { cls: 'warn', text: 'Reset Produk' },
    unit_create: { cls: 'ok', text: 'Tambah Satuan' },
    unit_update: { cls: 'info', text: 'Ubah Satuan' },
    unit_delete: { cls: 'fail', text: 'Hapus Satuan' },
    purchase_new_product: { cls: 'ok', text: 'Pembelian Baru' },
    purchase_restock: { cls: 'warn', text: 'Pembelian Stok' },
    tx_void: { cls: 'void', text: 'Void Transaksi' },
    user_create: { cls: 'ok', text: 'Tambah Pengguna' },
    user_update: { cls: 'info', text: 'Ubah Pengguna' },
    user_features: { cls: 'info', text: 'Akses Fitur' },
    user_password: { cls: 'warn', text: 'Ganti Sandi' },
    user_delete: { cls: 'fail', text: 'Hapus Pengguna' },
    settings_update: { cls: 'info', text: 'Pengaturan Toko' },
  };

  async function loadAndRenderLogs() {
    if (!hasFeature('pengguna')) return;
    if (!logsCache.length) {
      $('#logList').innerHTML = `<div class="empty">Memuat log aktivitas…</div>`;
    }
    try {
      const data = await api('/api/logs');
      logsCache = data.logs || [];
      if (activeFeature === 'pengguna') renderLogs();
    } catch (err) {
      $('#logList').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
      toast(err.message);
    }
  }

  function renderLogs() {
    if (!hasFeature('pengguna')) return;
    $('#logCategoryFilter').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.cat === logCategoryFilter);
    });
    $('#logPeriod').querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.period === logPeriod);
    });
    $('#logRange').hidden = logPeriod !== 'range';

    const q = logQuery.trim().toLowerCase();
    const list = logsCache.filter((l) => {
      const cat = l.category || 'auth';
      if (logCategoryFilter === 'admin_ops') {
        if (cat !== 'user' && cat !== 'settings') return false;
      } else if (logCategoryFilter !== 'all' && cat !== logCategoryFilter) {
        return false;
      }
      if (!inDateFilter(l.created_at, logPeriod, logFrom, logTo)) return false;
      if (q) {
        const hay = `${l.username || ''} ${l.name || ''} ${l.action || ''} ${l.summary || ''} ${l.ip || ''} ${l.user_agent || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $('#logCount').textContent = `Menampilkan ${num(list.length)} dari ${num(logsCache.length)} catatan aktivitas`;
    const container = $('#logList');
    if (!list.length) {
      container.innerHTML = `<div class="empty">Belum ada catatan aktivitas untuk filter ini.</div>`;
      return;
    }

    container.innerHTML = list.map((l) => {
      const act = l.action || l.event || '';
      const b = LOG_BADGE_MAP[act] || { cls: 'neutral', text: act || 'Aktivitas' };
      const dispName = l.name || l.username || '—';
      const device = shortUA(l.user_agent);
      const metaParts = [device, l.ip ? `IP: ${l.ip}` : ''].filter(Boolean);
      return `
        <div class="lrow">
          <div>
            <div class="lrow-main">
              <span class="pill ${b.cls}">${esc(b.text)}</span>
              <span class="lrow-user">${esc(dispName)}</span>
              ${l.username ? `<span class="lrow-uname">@${esc(l.username)}</span>` : ''}
            </div>
            ${l.summary ? `<div class="lrow-summary">${esc(l.summary)}</div>` : ''}
            ${metaParts.length ? `<div class="lrow-meta">${esc(metaParts.join(' · '))}</div>` : ''}
          </div>
          <div class="lrow-time">${fmtDateTimeSec(l.created_at)}</div>
        </div>`;
    }).join('');
  }

  /* ---------- Pengaturan Toko (Khusus Admin) ---------- */
  function fillSettingsForm() {
    if (!hasFeature('pengaturan')) return;
    const f = $('#settingsForm');
    for (const k of Object.keys(FALLBACK_SETTINGS)) f.elements[k].value = settings[k] ?? '';
  }

  function renderSettingsPreview() {
    const box = $('#settingsPreview');
    const f = $('#settingsForm');
    if (!box || !f) return;
    const name = f.elements.name.value.trim() || settings.name || 'Nama Toko';
    const address = f.elements.address.value.trim();
    const phone = f.elements.phone.value.trim();
    const note = f.elements.note.value.trim();
    const contact = [address, phone && `Telp. ${phone}`].filter(Boolean);
    box.innerHTML = `
      <div class="rp-head">
        <img src="/logo.png" alt="Logo" />
        <div>
          <strong>${esc(name)}</strong>
          ${contact.map((c) => `<span>${esc(c)}</span>`).join('')}
        </div>
      </div>
      <div class="rp-sample"><span>Contoh Barang × 1</span><span>Rp15.000</span></div>
      <div class="rp-foot">
        <div class="rp-thanks">Terima kasih atas kunjungan Anda</div>
        ${note ? `<div class="rp-note">${esc(note)}</div>` : '<div class="rp-note">Belum ada catatan kaki struk.</div>'}
      </div>`;
  }

  /* ---------- Modal Struk & Toast ---------- */
  function openModal(id) {
    closeNav();
    closeExportMenu();
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeModals() {
    closeExportMenu();
    document.querySelectorAll('.modal.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
  }

  /* ---------- Events ---------- */
  // Sidebar navigation & Beranda quick jumps
  el.sideNav.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (!btn || btn.hidden) return;
    switchFeature(btn.dataset.nav);
  });
  $('#homeFeatureCards').addEventListener('click', (e) => {
    const card = e.target.closest('[data-jump]');
    if (!card) return;
    switchFeature(card.dataset.jump);
  });
  $('#btnNextQuote').addEventListener('click', () => {
    quoteIndex = (quoteIndex + 1) % MOTIVATIONS.length;
    renderBerandaQuote();
  });

  // Desktop hide/show sidebar & mobile sandwich drawer & mobile cart jump bar
  if (el.btnToggleSidebar) el.btnToggleSidebar.addEventListener('click', () => setSidebarHidden(!sidebarHidden));
  if (el.btnMenu) el.btnMenu.addEventListener('click', toggleNav);
  if ($('#btnCloseNav')) $('#btnCloseNav').addEventListener('click', closeNav);
  if (el.navBackdrop) el.navBackdrop.addEventListener('click', closeNav);
  if (el.mobileCartBar && el.cartSection) {
    el.mobileCartBar.addEventListener('click', () => {
      el.cartSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if ('IntersectionObserver' in window) {
      const cartObs = new IntersectionObserver((entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        el.mobileCartBar.classList.toggle('cart-in-view', visible);
      }, { threshold: 0.15 });
      cartObs.observe(el.cartSection);
    }
  }

  // Kasir catalog & sorting
  el.chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    activeCat = b.dataset.cat; renderChips(); renderGrid();
  });
  $('#catalogSortBy').addEventListener('change', (e) => {
    catalogSortBy = e.target.value;
    renderGrid();
  });
  $('#catalogSortDir').addEventListener('click', (e) => {
    catalogSortDir = catalogSortDir === 'asc' ? 'desc' : 'asc';
    updateSortButton(e.currentTarget, catalogSortDir);
    renderGrid();
  });
  el.grid.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-pick-unit]');
    if (pill) {
      e.stopPropagation();
      selectedUnitByProduct.set(pill.dataset.pid, pill.dataset.pickUnit);
      renderGrid();
      return;
    }
    const card = e.target.closest('.card'); if (!card) return;
    const p = findProduct(card.dataset.id); if (!p) return;
    addToCart(getSelectedUnit(p).id);
  });
  el.grid.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) {
      e.preventDefault();
      const p = findProduct(e.target.dataset.id);
      if (p) addToCart(getSelectedUnit(p).id);
    }
  });
  el.search.addEventListener('input', () => { query = el.search.value; renderGrid(); });
  el.search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const list = filtered();
      const target = list.find((p) => { const u = getSelectedUnit(p); return u.stock > 0 && u.price > 0; }) || list[0];
      if (target) {
        const u = getSelectedUnit(target);
        if (addToCart(u.id)) {
          toast(`${fullName(target, u)} ditambahkan`);
          el.search.select();
        }
      }
    }
  });

  // Cart
  el.cartItems.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const uid = b.closest('.item').dataset.uid;
    if (b.dataset.act === 'inc') addToCart(uid, 1);
    if (b.dataset.act === 'dec') addToCart(uid, -1);
    if (b.dataset.act === 'remove') setQty(uid, 0);
  });
  el.cartItems.addEventListener('input', (e) => {
    if (e.target.dataset.act !== 'qty') return;
    const uid = e.target.closest('.item')?.dataset.uid;
    const found = uid ? findUnit(uid) : null;
    e.target.value = found && isCombinedUnit(found.u)
      ? sanitizeIntInput(e.target.value)
      : sanitizeDecimalInput(e.target.value);
  });
  el.cartItems.addEventListener('change', (e) => {
    if (e.target.dataset.act !== 'qty') return;
    const uid = e.target.closest('.item').dataset.uid;
    const v = parseDecimal(e.target.value);
    if (Number.isNaN(v)) { renderCart(); return; }
    setQty(uid, v);
  });
  el.cartItems.addEventListener('keydown', (e) => {
    if (e.target.dataset.act === 'qty' && e.key === 'Enter') e.target.blur();
  });

  $('#btnClear').addEventListener('click', () => {
    if (!cart.size && !(el.buyer?.value || '').trim() && !digits(el.discount?.value || '')) return;
    cart.clear();
    if (el.buyer) el.buyer.value = '';
    if (el.discount) el.discount.value = '';
    el.cash.value = '';
    renderCart();
    toast('Pesanan dikosongkan');
  });

  if (el.discount) {
    el.discount.addEventListener('input', () => {
      const v = digits(el.discount.value);
      el.discount.value = v ? num(v) : '';
      renderTotals();
    });
    el.discount.addEventListener('change', () => {
      const sub = cartSubtotal();
      const raw = digits(el.discount.value);
      if (sub > 0 && raw > sub) {
        el.discount.value = num(sub);
        renderTotals();
        toast('Potongan maksimal sebesar total belanja');
      }
    });
  }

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
  window.addEventListener('resize', () => {
    fitPaper();
    if (window.innerWidth > 960) closeNav();
  });

  window.addEventListener('focus', () => {
    if (!currentUser || document.querySelector('.modal.open')) return;
    if (activeFeature === 'pantauan') loadAdminDashboard();
    else if (activeFeature === 'pembelian') loadAndRenderPurchases();
    else if (activeFeature === 'riwayat') loadAndRenderHistory();
    else if (activeFeature === 'kasir' || activeFeature === 'produk') refreshProductsSilent();
  });

  // Pembelian multi-item events
  const pForm = $('#purchaseForm');
  const pItemsEl = $('#purchaseItems');
  $('#btnAddPurchaseItem').addEventListener('click', () => {
    addPurchaseItemRow({ focus: true });
  });
  pItemsEl.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-pitem-del]');
    if (!delBtn || delBtn.disabled) return;
    const row = delBtn.closest('.pitem-card');
    if (row && pItemsEl.querySelectorAll('.pitem-card').length > 1) {
      row.remove();
      updatePurchaseRowMeta();
    }
  });
  pItemsEl.addEventListener('input', (e) => {
    const t = e.target;
    const pf = t.dataset.pf;
    if (!pf) return;
    const row = t.closest('.pitem-card');
    if (pf === 'name') {
      syncPurchaseRowMatch(row);
    } else if (pf === 'cost') {
      const v = digits(t.value); t.value = v ? num(v) : '';
      updatePurchaseDraftSummary();
    } else if (pf === 'stock') {
      t.value = row?.dataset.intOnly === '1' ? sanitizeIntInput(t.value) : sanitizeDecimalInput(t.value);
    }
  });
  pItemsEl.addEventListener('change', (e) => {
    const t = e.target;
    const pf = t.dataset.pf;
    if (!pf) return;
    const row = t.closest('.pitem-card');
    if (pf === 'name') {
      syncPurchaseRowMatch(row);
    } else if (pf === 'unitId' && row?.dataset.matchedPid) {
      syncPurchaseRowStockMode(row);
    }
  });
  pForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasFeature('pembelian')) return;
    const f = e.target.elements;
    const invoiceNo = f.invoiceNo.value.trim();
    const supplier = f.supplier.value.trim();
    const note = f.note.value.trim();
    if (!supplier) return toast('Nama supplier wajib diisi');

    const rows = [...pItemsEl.querySelectorAll('.pitem-card')];
    if (!rows.length) return toast('Tambahkan minimal satu item barang');

    const items = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = ($('[data-pf="name"]', row)?.value || '').trim();
      const category = ($('[data-pf="category"]', row)?.value || '').trim() || 'Lainnya';
      const stock = parseDecimal($('[data-pf="stock"]', row)?.value || '');
      const cost = digits($('[data-pf="cost"]', row)?.value || '');

      if (!name) return toast(`Item #${i + 1}: Nama barang wajib diisi`);
      if (!Number.isFinite(stock) || stock <= 0) return toast(`Item #${i + 1}: Masukkan jumlah stok masuk lebih dari 0`);
      if (row.dataset.intOnly === '1' && !isWholeNumber(stock)) {
        return toast(`Item #${i + 1}: Jumlah untuk satuan gabungan harus bilangan bulat`);
      }

      const itemPayload = { name, category, stock, cost };
      if (row.dataset.matchedPid) {
        itemPayload.productId = row.dataset.matchedPid;
        itemPayload.unitId = $('[data-pf="unitId"]', row)?.value || null;
      } else {
        itemPayload.unit = ($('[data-pf="unit"]', row)?.value || '').trim();
      }
      items.push(itemPayload);
    }

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/purchases', {
        method: 'POST',
        body: { invoiceNo, supplier, note, items },
      });
      purchasesCache = data.purchases || purchasesCache;
      purchaseSuppliers = data.suppliers || purchaseSuppliers;
      if (Array.isArray(data.products)) applyProducts(data.products);
      resetPurchaseForm();
      populatePurchaseDatalists();
      renderPurchases();
      f.invoiceNo.focus();
      const cnt = data.count || items.length;
      toast(`Pembelian (${cnt} item) disimpan — stok Pengelolaan Produk diperbarui`);
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
  $('#btnRefreshPurchases').addEventListener('click', () => loadAndRenderPurchases());
  $('#purchasePeriod').addEventListener('click', (e) => {
    if (!hasFeature('pembelian')) return;
    const b = e.target.closest('.chip'); if (!b) return;
    purchasePeriod = b.dataset.period;
    renderPurchases();
  });
  $('#purchaseFrom').addEventListener('change', (e) => { purchaseFrom = e.target.value; renderPurchases(); });
  $('#purchaseTo').addEventListener('change', (e) => { purchaseTo = e.target.value; renderPurchases(); });
  $('#purchaseSupplier').addEventListener('change', (e) => { purchaseSupplier = e.target.value; renderPurchases(); });
  $('#purchaseSearch').addEventListener('input', (e) => { purchaseQuery = e.target.value; renderPurchases(); });
  $('#btnExportPurchases').addEventListener('click', (e) => {
    e.stopPropagation();
    const menu = $('#purchaseExportMenu');
    const willOpen = menu.hidden;
    closeExportMenu();
    menu.hidden = !willOpen;
    e.currentTarget.setAttribute('aria-expanded', String(willOpen));
  });
  $('#purchaseExportMenu').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pexport]'); if (!btn) return;
    exportPurchases(btn.dataset.pexport);
  });

  // Penjualan filters
  $('#dashPeriod').addEventListener('click', (e) => {
    if (!hasFeature('pantauan')) return;
    const b = e.target.closest('.chip'); if (!b) return;
    dashPeriod = b.dataset.period;
    renderAdminDashboard();
  });
  $('#dashFrom').addEventListener('change', (e) => { dashFrom = e.target.value; renderAdminDashboard(); });
  $('#dashTo').addEventListener('change', (e) => { dashTo = e.target.value; renderAdminDashboard(); });
  $('#dashProduct').addEventListener('change', (e) => { dashProduct = e.target.value; renderAdminDashboard(); });
  $('#dashMetric').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    dashMetric = b.dataset.metric;
    renderAdminDashboard();
  });
  $('#btnDashRefresh').addEventListener('click', () => loadAdminDashboard());
  $('#btnDashManageStock').addEventListener('click', () => {
    if (!hasFeature('produk')) return;
    productStockFilter = products.some((p) => p.stock <= 0) ? 'out' : products.some((p) => p.stock <= LOW_STOCK) ? 'low' : 'all';
    switchFeature('produk');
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
      if (data.settings) { settings = { ...FALLBACK_SETTINGS, ...data.settings }; }
      products = Array.isArray(data.products) ? data.products : [];
      lastSyncAt = Date.now();
      applyAuth();
      toast(`Selamat datang, ${currentUser.name}`);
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

  // Riwayat transaksi
  $('#btnRefreshHistory').addEventListener('click', () => loadAndRenderHistory());
  $('#historyPeriod').addEventListener('click', (e) => {
    if (!hasFeature('riwayat')) return;
    const b = e.target.closest('.chip'); if (!b) return;
    historyPeriod = b.dataset.period;
    renderHistory();
  });
  $('#historyFrom').addEventListener('change', (e) => { historyFrom = e.target.value; renderHistory(); });
  $('#historyTo').addEventListener('change', (e) => { historyTo = e.target.value; renderHistory(); });
  $('#historyCashier').addEventListener('change', (e) => {
    if (!hasFeature('riwayat')) return;
    historyCashier = e.target.value;
    renderHistory();
  });
  $('#historySearch').addEventListener('input', (e) => {
    if (!hasFeature('riwayat')) return;
    historyQuery = e.target.value;
    renderHistory();
  });
  $('#historyList').addEventListener('click', (e) => {
    if (!hasFeature('riwayat')) return;
    const b = e.target.closest('[data-hact]'); if (!b) return;
    const no = b.closest('.hrow').dataset.no;
    if (b.dataset.hact === 'view') {
      const tx = historyCache.find((x) => x.no === no);
      if (tx) openReceipt(tx, true);
    } else if (b.dataset.hact === 'void') {
      voidTransaction(no);
    }
  });
  $('#btnExportData').addEventListener('click', (e) => {
    e.stopPropagation();
    const menu = $('#exportMenu');
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    e.currentTarget.setAttribute('aria-expanded', String(willOpen));
  });
  $('#exportMenu').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-export]'); if (!btn) return;
    exportHistory(btn.dataset.export);
  });

  // Pengelolaan produk & satuan terhubung
  $('#btnRefreshProducts').addEventListener('click', () => refreshProductsForManager());
  $('#productStockFilter').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    productStockFilter = b.dataset.sf;
    renderProductList();
  });
  $('#productSortBy').addEventListener('change', (e) => {
    productSortBy = e.target.value;
    renderProductList();
  });
  $('#productSortDir').addEventListener('click', (e) => {
    productSortDir = productSortDir === 'asc' ? 'desc' : 'asc';
    updateSortButton(e.currentTarget, productSortDir);
    renderProductList();
  });
  $('#productSearch').addEventListener('input', (e) => {
    productSearchQuery = e.target.value;
    renderProductList();
  });
  $('#addForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasFeature('produk')) return;
    const f = e.target.elements;
    const price = digits(f.price.value);
    const stock = parseDecimal(f.stock.value);
    if (!f.name.value.trim()) return toast('Nama barang wajib diisi');
    if (Number.isNaN(stock)) return toast('Masukkan jumlah stok yang valid (bisa desimal, mis. 2.5)');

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
    e.target.value = sanitizeDecimalInput(e.target.value);
  });

  $('#plist').addEventListener('input', (e) => {
    const target = e.target;
    if (target.dataset.f === 'price' || target.dataset.ufield === 'price' || target.name === 'price') {
      const v = digits(target.value); target.value = v ? num(v) : '';
    } else if (target.dataset.f === 'stock') {
      target.value = sanitizeDecimalInput(target.value);
    } else if (target.dataset.ufield === 'stock') {
      const sub = target.closest('.unit-subrow');
      const found = sub ? findUnit(sub.dataset.uid) : null;
      target.value = found && isCombinedUnit(found.u)
        ? sanitizeIntInput(target.value)
        : sanitizeDecimalInput(target.value);
    } else if (target.dataset.ufield === 'conversion' || target.name === 'conversion') {
      const raw = target.value.replace(/\D/g, '');
      target.value = raw === '' ? '' : String(parseInt(raw, 10));
    }
  });

  $('#plist').addEventListener('change', async (e) => {
    if (!hasFeature('produk')) return;

    const uf = e.target.dataset.ufield;
    if (uf) {
      const sub = e.target.closest('.unit-subrow');
      const uid = sub.dataset.uid;
      const found = findUnit(uid);
      if (!found) return;
      const { u } = found;
      const body = { action: 'update_unit', unitId: uid };
      if (uf === 'unit') {
        const v = e.target.value.trim();
        if (!v) { e.target.value = u.unit; return toast('Nama satuan tidak boleh kosong'); }
        body.unit = v;
      } else if (uf === 'conversion') {
        const v = digits(e.target.value);
        if (v < 1) { e.target.value = String(u.conversion); return toast('Isi per satuan minimal 1'); }
        body.conversion = v;
      } else if (uf === 'price') {
        body.price = digits(e.target.value);
      } else if (uf === 'stock') {
        const v = parseDecimal(e.target.value);
        const combined = isCombinedUnit(u);
        if (Number.isNaN(v)) {
          e.target.value = combined ? String(floorWhole(u.stock)) : fmtStockInput(u.stock);
          return toast('Stok tidak valid');
        }
        if (combined && !isWholeNumber(v)) {
          e.target.value = String(floorWhole(u.stock));
          return toast('Stok satuan gabungan harus bilangan bulat');
        }
        body.stock = combined ? Math.round(v) : v;
      }

      try {
        const data = await api('/api/products', { method: 'POST', body });
        applyProducts(data.products);
        renderProductList();
        toast('Satuan & stok terhubung diperbarui');
      } catch (err) {
        renderProductList();
        toast(err.message);
      }
      return;
    }

    const f = e.target.dataset.f; if (!f) return;
    const p = findProduct(e.target.closest('.prow').dataset.id); if (!p) return;

    const patch = { id: p.id };
    if (f === 'price') {
      patch.price = digits(e.target.value);
    } else if (f === 'stock') {
      const v = parseDecimal(e.target.value);
      if (Number.isNaN(v)) { e.target.value = fmtStockInput(p.stock); return toast('Stok tidak valid'); }
      patch.stock = v;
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
      renderProductList();
    } catch (err) {
      e.target.value = f === 'price' ? (p.price > 0 ? num(p.price) : '') : f === 'stock' ? fmtStockInput(p.stock) : String(p[f]);
      toast(err.message);
    }
  });

  $('#plist').addEventListener('submit', async (e) => {
    const form = e.target.closest('.add-unit-form');
    if (!form || !hasFeature('produk')) return;
    e.preventDefault();
    const pid = form.dataset.pid;
    const unit = form.elements.unit.value.trim();
    const conversion = digits(form.elements.conversion.value);
    const price = digits(form.elements.price.value);
    if (!unit || conversion < 1) {
      return toast('Lengkapi nama satuan dan isi (≥ 1)');
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/products', {
        method: 'POST',
        body: { action: 'add_unit', productId: pid, unit, conversion, price },
      });
      addingUnitForProduct = null;
      applyProducts(data.products);
      renderProductList();
      toast(`Satuan "${unit}" ditambahkan`);
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('#plist').addEventListener('click', async (e) => {
    if (!hasFeature('produk')) return;
    const act = e.target.closest('[data-pact]');
    if (act) {
      const pact = act.dataset.pact;
      if (pact === 'toggle-add-unit') {
        const pid = act.closest('.prow').dataset.id;
        addingUnitForProduct = addingUnitForProduct === pid ? null : pid;
        renderProductList();
        const inp = $(`.add-unit-form[data-pid="${pid}"] input[name="unit"]`);
        if (inp) inp.focus();
        return;
      }
      if (pact === 'cancel-add-unit') {
        addingUnitForProduct = null;
        renderProductList();
        return;
      }
      if (pact === 'restock') {
        const p = findProduct(act.closest('.prow').dataset.id);
        if (!p) return;
        const baseU = getBaseUnit(p);
        const raw = prompt(`Tambah stok "${p.name}" dalam satuan ${baseU.unit || 'dasar'} (saat ini: ${fmtQty(p.stock)}):`, '10');
        if (raw === null) return;
        const add = parseDecimal(raw);
        if (!Number.isFinite(add) || add <= 0) return toast('Masukkan jumlah stok lebih dari 0');
        try {
          const data = await api('/api/products', { method: 'POST', body: { action: 'restock', id: p.id, add } });
          applyProducts(data.products);
          renderProductList();
          const updated = findProduct(p.id);
          toast(`Stok ${p.name} +${fmtQty(add)} (kini ${fmtQty(updated ? updated.stock : roundQty(p.stock + add))})`);
        } catch (err) {
          toast(err.message);
        }
        return;
      }
      if (pact === 'restock-unit') {
        const sub = act.closest('.unit-subrow');
        const found = findUnit(sub.dataset.uid);
        if (!found) return;
        const { p, u } = found;
        const combined = isCombinedUnit(u);
        const curDisplay = combined ? String(floorWhole(u.stock)) : fmtQty(u.stock);
        const raw = prompt(`Tambah stok "${p.name}" dalam satuan ${u.unit} (isi ${u.conversion}, stok saat ini: ${curDisplay} ${u.unit}):`, '1');
        if (raw === null) return;
        const add = parseDecimal(raw);
        if (!Number.isFinite(add) || add <= 0) return toast('Masukkan jumlah stok lebih dari 0');
        if (combined && !isWholeNumber(add)) {
          return toast(`Jumlah restok untuk satuan gabungan (${u.unit}) harus bilangan bulat`);
        }
        const addVal = combined ? Math.round(add) : add;
        try {
          const data = await api('/api/products', { method: 'POST', body: { action: 'restock', id: p.id, unitId: u.id, add: addVal } });
          applyProducts(data.products);
          renderProductList();
          const addedBase = data.addedBase !== undefined ? data.addedBase : roundQty(addVal * u.conversion);
          toast(`Stok ${p.name} +${fmtQty(addVal)} ${u.unit} (+${fmtQty(addedBase)} satuan dasar)`);
        } catch (err) {
          toast(err.message);
        }
        return;
      }
      if (pact === 'del-unit') {
        const sub = act.closest('.unit-subrow');
        const found = findUnit(sub.dataset.uid);
        if (!found) return;
        if (!confirm(`Hapus satuan "${found.u.unit}" dari "${found.p.name}"?`)) return;
        try {
          const data = await api('/api/products', { method: 'POST', body: { action: 'delete_unit', unitId: found.u.id } });
          applyProducts(data.products);
          renderProductList();
          toast(`Satuan "${found.u.unit}" dihapus`);
        } catch (err) {
          toast(err.message);
        }
        return;
      }
    }

    const del = e.target.closest('.prow .del'); if (!del) return;
    const id = del.closest('.prow').dataset.id;
    const p = findProduct(id);
    if (!p || !confirm(`Hapus produk "${p.name}" beserta semua satuannya?`)) return;
    try {
      const data = await api('/api/products', { method: 'DELETE', body: { id } });
      applyProducts(data.products);
      renderProductList();
    } catch (err) {
      toast(err.message);
    }
  });

  // Pengguna & Pengaturan Akses Fitur (khusus Admin)
  $('#addUserFeatures').addEventListener('change', (e) => {
    const cb = e.target.closest('input[name="addFeature"]');
    if (!cb) return;
    cb.closest('.perm-pill')?.classList.toggle('is-checked', cb.checked);
  });

  $('#addUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasFeature('pengguna')) return;
    const f = e.target.elements;
    const name = f.name.value.trim();
    const username = f.username.value.trim();
    const password = f.password.value;
    if (!name || !username) return toast('Lengkapi nama dan nama pengguna');
    if (/\s/.test(username)) return toast('Nama pengguna tidak boleh mengandung spasi');
    if (username.toLowerCase() === 'admin' || name.toLowerCase() === 'admin') {
      return toast('Nama "Admin" dicadangkan khusus untuk akun Admin utama');
    }
    if (password.length < 4) return toast('Kata sandi minimal 4 karakter');

    const picked = [...$('#addUserFeatures').querySelectorAll('input[name="addFeature"]:checked')].map((c) => c.value);

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/users', { method: 'POST', body: { name, username, password, features: picked } });
      users = data.users || [];
      renderUserList();
      e.target.reset();
      renderAddUserFeatureChecks();
      f.name.focus();
      toast(`Pengguna "${name}" ditambahkan`);
      loadAndRenderLogs();
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('#userList').addEventListener('input', (e) => {
    if (!hasFeature('pengguna') || e.target.dataset.uf !== 'password') return;
    const saveBtn = e.target.closest('.pw-cell')?.querySelector('[data-uact="save-pw"]');
    if (saveBtn) saveBtn.disabled = !e.target.value;
  });

  $('#userList').addEventListener('keydown', (e) => {
    if (!hasFeature('pengguna') || e.target.dataset.uf !== 'password' || e.key !== 'Enter') return;
    e.preventDefault();
    const u = findUser(e.target.closest('.user-card').dataset.uid);
    changeUserPassword(u, e.target);
  });

  $('#userList').addEventListener('change', async (e) => {
    if (!hasFeature('pengguna')) return;
    const card = e.target.closest('.user-card');
    if (!card) return;
    const u = findUser(card.dataset.uid);
    if (!u || isLockedAdminUser(u)) return;

    // 1. Centang / lepas akses fitur
    if (e.target.dataset.perm) {
      const pill = e.target.closest('.perm-pill');
      if (pill) pill.classList.toggle('is-checked', e.target.checked);
      const nextFeatures = [...card.querySelectorAll('input[data-perm]:checked')].map((cb) => cb.dataset.perm);
      const allCbs = card.querySelectorAll('input[data-perm]');
      allCbs.forEach((cb) => { cb.disabled = true; });
      try {
        const data = await api('/api/users', { method: 'PATCH', body: { id: u.id, features: nextFeatures } });
        users = data.users || users;
        renderUserList();
        toast(`Akses fitur ${u.name} diperbarui`);
        loadAndRenderLogs();
      } catch (err) {
        renderUserList();
        toast(err.message);
      }
      return;
    }

    // 2. Edit nama atau username
    const f = e.target.dataset.uf;
    if (!f || f === 'password') return;

    const patch = { id: u.id };
    if (f === 'name') {
      const v = e.target.value.trim();
      if (!v) { e.target.value = u.name; return; }
      patch.name = v;
    } else if (f === 'username') {
      const v = e.target.value.trim();
      if (!v || /\s/.test(v)) { e.target.value = u.username; return toast('Nama pengguna tidak valid'); }
      patch.username = v;
    }

    try {
      const data = await api('/api/users', { method: 'PATCH', body: patch });
      users = data.users || users;
      renderUserList();
      toast('Data pengguna diperbarui');
      loadAndRenderLogs();
    } catch (err) {
      e.target.value = u[f];
      toast(err.message);
    }
  });

  $('#userList').addEventListener('click', async (e) => {
    if (!hasFeature('pengguna')) return;
    const card = e.target.closest('.user-card');
    if (!card) return;
    const u = findUser(card.dataset.uid);
    if (!u || isLockedAdminUser(u)) return;

    const savePwBtn = e.target.closest('[data-uact="save-pw"]');
    if (savePwBtn) {
      const input = card.querySelector('[data-uf="password"]');
      changeUserPassword(u, input);
      return;
    }
    const b = e.target.closest('.del');
    if (!b || b.disabled) return;
    if (!confirm(`Hapus pengguna "${u.name}" (@${u.username})?`)) return;
    try {
      const data = await api('/api/users', { method: 'DELETE', body: { id: u.id } });
      users = data.users || [];
      renderUserList();
      toast(`Pengguna "${u.name}" dihapus`);
      loadAndRenderLogs();
    } catch (err) {
      toast(err.message);
    }
  });

  // Log Aktivitas filters (di bawah halaman Pengguna)
  $('#logCategoryFilter').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    logCategoryFilter = b.dataset.cat;
    renderLogs();
  });
  $('#logPeriod').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    logPeriod = b.dataset.period;
    renderLogs();
  });
  $('#logFrom').addEventListener('change', (e) => { logFrom = e.target.value; renderLogs(); });
  $('#logTo').addEventListener('change', (e) => { logTo = e.target.value; renderLogs(); });
  $('#logSearch').addEventListener('input', (e) => { logQuery = e.target.value; renderLogs(); });
  $('#btnRefreshLogs').addEventListener('click', () => loadAndRenderLogs());

  // Pengaturan Toko (khusus Admin)
  $('#settingsForm').addEventListener('input', renderSettingsPreview);
  $('#settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasFeature('pengaturan')) return;
    const f = e.target.elements;
    const body = {};
    for (const k of Object.keys(FALLBACK_SETTINGS)) body[k] = f[k].value.trim();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('/api/settings', { method: 'PUT', body });
      settings = { ...FALLBACK_SETTINGS, ...data.settings };
      renderHeader();
      renderSettingsPreview();
      toast('Pengaturan toko disimpan');
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // Tutup modal struk & menu ekspor
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#exportWrap') && !e.target.closest('#purchaseExportWrap')) closeExportMenu();
    if (e.target.closest('[data-close]')) return closeModals();
    if (e.target.classList.contains('modal') || e.target.classList.contains('receipt-wrap')) closeModals();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (el.sidebar?.classList.contains('open')) return closeNav();
      return closeModals();
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && currentUser && activeFeature === 'kasir' && !document.querySelector('.modal.open') && !el.sidebar?.classList.contains('open')) {
      e.preventDefault();
      el.search.focus();
    }
  });

  /* ---------- Init ---------- */
  renderHeader();
  tickClock(); setInterval(tickClock, 15000);
  bootstrap();
})();
