# Kasir · Toko Sembako (`gcashier`)

Aplikasi kasir (POS) web untuk toko sembako dengan pelacakan stok real-time, riwayat transaksi (khusus Admin), manajemen pengguna berbasis peran, dan cetak/unduh struk format kertas continuous form `9,5 × 5,5 inci`.

Dibangun tanpa framework build (HTML/CSS/JS murni + Vercel Serverless API + Supabase PostgreSQL).

---

## Fitur Utama
- **Multi-User & Hak Akses Server-Side** (`HttpOnly` signed cookie + `scrypt` password hashing):
  - **Admin** (`Admin` / `789789`): akses penuh — kasir, riwayat transaksi, pembatalan/void + pengembalian stok, ekspor CSV, kelola produk & stok, kelola pengguna & ganti sandi, pengaturan toko.
  - **Kasir** (`Sabrina`, `Puput`, `Lilik` / `123456`): fokus pada transaksi kasir & cetak struk; tidak dapat mengakses riwayat transaksi, produk, pengguna, atau pengaturan.
- **Pelacakan Stok Atomik**:
  - Validasi stok di katalog, keranjang, dan transaksi atomik di PostgreSQL (`rpc_checkout`) agar aman saat multi-perangkat.
  - Indikator stok menipis (`≤ 5`) dan stok habis, plus restok cepat di **Kelola Produk & Stok**.
- **Struk Continuous Form (`9,5 × 5,5 in`)**:
  - Pratinjau kertas dengan lubang traktor, cetak langsung (`@media print`), dan unduh PNG resolusi tinggi via `<canvas>` tanpa library.

---

## Setup Database (Supabase)

1. Buka **Supabase Dashboard** proyek Anda → **SQL Editor**.
2. Salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) lalu klik **Run**.
   - Script ini bersifat *idempotent* (aman dijalankan ulang) dan membuat tabel `app_users`, `products`, `store_settings`, `invoice_counters`, `transactions`, mengaktifkan **Row Level Security (RLS)**, fungsi RPC atomik (`rpc_checkout`, `rpc_void_transaction`), serta data awal (4 pengguna + 20 produk + pengaturan toko).

---

## Deploy ke Vercel

1. Hubungkan repositori GitHub ini ke proyek baru di **Vercel** (Framework Preset: **Other**).
2. Di **Project Settings → Environment Variables**, tambahkan:
   - `SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `SUPABASE_SECRET_KEY` = `sb_secret_...` *(Secret API Key dari Supabase Project Settings → API Keys)*
   - *(Opsional)* `SESSION_SECRET` = string acak panjang untuk tanda tangan cookie sesi.
3. Klik **Deploy**.

> **Catatan Keamanan:** Jangan pernah menaruh `SUPABASE_SECRET_KEY` di kode frontend atau commit ke GitHub. Semua query Supabase dijalankan hanya di sisi server melalui folder `api/`.

---

## Menjalankan Lokal

1. Salin `.env.example` menjadi `.env.local` lalu isi `SUPABASE_URL` dan `SUPABASE_SECRET_KEY`.
2. Jalankan:
   ```bash
   npm start
   ```
3. Buka `http://127.0.0.1:4173`.
