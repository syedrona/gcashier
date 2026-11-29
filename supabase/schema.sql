-- =====================================================================
-- Kasir Toko Sembako (gcashier) — Skema Database Supabase (PostgreSQL)
-- Jalankan file ini 1x di Supabase Dashboard -> SQL Editor -> Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- 1. Tabel Pengguna (Admin & Kasir)
create table if not exists public.app_users (
  id text primary key,
  username text not null,
  name text not null,
  role text not null check (role in ('admin', 'kasir')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists app_users_username_lower_uidx
  on public.app_users (lower(username));

-- 2. Tabel Produk & Stok
create table if not exists public.products (
  id text primary key,
  name text not null,
  unit text not null default '',
  category text not null default 'Lainnya',
  price integer not null check (price > 0),
  stock integer not null default 0 check (stock >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Tabel Pengaturan Toko (1 baris singleton id = 1)
create table if not exists public.store_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  address text not null default '',
  phone text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now()
);

-- 4. Tabel Counter Nomor Struk Harian
create table if not exists public.invoice_counters (
  day text primary key,
  seq integer not null default 0
);

-- 5. Tabel Riwayat Transaksi
create table if not exists public.transactions (
  no text primary key,
  created_at timestamptz not null default now(),
  cashier text not null default '',
  cashier_username text not null default '',
  items jsonb not null default '[]'::jsonb,
  total integer not null check (total >= 0),
  cash integer not null check (cash >= 0),
  change_amount integer not null check (change_amount >= 0),
  voided boolean not null default false,
  voided_at timestamptz,
  voided_by text
);

create index if not exists transactions_created_at_idx
  on public.transactions (created_at desc);

-- =====================================================================
-- Row Level Security (RLS)
-- Aktifkan RLS tanpa policy publik: hanya server Vercel dengan
-- SUPABASE_SECRET_KEY (service_role) yang dapat membaca/menulis data.
-- =====================================================================
alter table public.app_users enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.transactions enable row level security;

-- =====================================================================
-- RPC Atomik: Checkout (validasi & kurangi stok, nomor struk harian, simpan transaksi)
-- =====================================================================
create or replace function public.rpc_checkout(
  p_cashier text,
  p_cashier_username text,
  p_cash integer,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_req record;
  v_prod public.products%rowtype;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_line_total integer;
  v_display_name text;
  v_day text;
  v_seq integer;
  v_no text;
  v_tx public.transactions%rowtype;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  -- Agregasi item berdasarkan id dan kunci baris produk secara terurut (hindari deadlock)
  for v_req in
    select
      elem->>'id' as id,
      sum((elem->>'qty')::integer)::integer as qty
    from jsonb_array_elements(p_items) as elem
    group by elem->>'id'
    order by elem->>'id'
  loop
    if v_req.id is null or v_req.qty is null or v_req.qty <= 0 then
      raise exception 'INVALID_ITEM';
    end if;

    select * into v_prod
    from public.products
    where id = v_req.id
    for update;

    if not found then
      raise exception 'PRODUCT_NOT_FOUND:%', v_req.id;
    end if;

    if v_prod.stock < v_req.qty then
      raise exception 'INSUFFICIENT_STOCK:%:%', v_prod.name, v_prod.stock;
    end if;

    update public.products
    set stock = stock - v_req.qty
    where id = v_prod.id;

    v_line_total := v_prod.price * v_req.qty;
    v_total := v_total + v_line_total;
    v_display_name := case
      when coalesce(v_prod.unit, '') <> '' then v_prod.name || ' ' || replace(v_prod.unit, ' ', chr(160))
      else v_prod.name
    end;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_prod.id,
      'name', v_display_name,
      'qty', v_req.qty,
      'price', v_prod.price,
      'total', v_line_total
    ));
  end loop;

  if p_cash is null or p_cash < v_total then
    raise exception 'INSUFFICIENT_CASH';
  end if;

  v_day := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD');

  insert into public.invoice_counters (day, seq)
  values (v_day, 1)
  on conflict (day) do update
    set seq = public.invoice_counters.seq + 1
  returning seq into v_seq;

  v_no := 'INV-' || v_day || '-' || lpad(v_seq::text, 4, '0');

  insert into public.transactions (
    no, cashier, cashier_username, items, total, cash, change_amount, voided
  ) values (
    v_no,
    coalesce(p_cashier, ''),
    coalesce(p_cashier_username, ''),
    v_items,
    v_total,
    p_cash,
    p_cash - v_total,
    false
  )
  returning * into v_tx;

  return jsonb_build_object(
    'no', v_tx.no,
    'date', v_tx.created_at,
    'cashier', v_tx.cashier,
    'cashierUsername', v_tx.cashier_username,
    'items', v_tx.items,
    'total', v_tx.total,
    'cash', v_tx.cash,
    'change', v_tx.change_amount,
    'voided', v_tx.voided,
    'voidedAt', v_tx.voided_at,
    'voidedBy', v_tx.voided_by
  );
end;
$$;

-- =====================================================================
-- RPC Atomik: Batalkan Transaksi (void + kembalikan stok)
-- =====================================================================
create or replace function public.rpc_void_transaction(
  p_no text,
  p_voided_by text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_tx public.transactions%rowtype;
  v_item jsonb;
  v_qty integer;
  v_pid text;
begin
  select * into v_tx
  from public.transactions
  where no = p_no
  for update;

  if not found then
    raise exception 'TX_NOT_FOUND';
  end if;

  if v_tx.voided then
    raise exception 'TX_ALREADY_VOIDED';
  end if;

  update public.transactions
  set
    voided = true,
    voided_at = now(),
    voided_by = coalesce(p_voided_by, '')
  where no = p_no
  returning * into v_tx;

  for v_item in select * from jsonb_array_elements(v_tx.items)
  loop
    v_pid := v_item->>'id';
    v_qty := coalesce((v_item->>'qty')::integer, 0);
    if v_pid is not null and v_qty > 0 then
      update public.products
      set stock = stock + v_qty
      where id = v_pid;
    end if;
  end loop;

  return jsonb_build_object(
    'no', v_tx.no,
    'date', v_tx.created_at,
    'cashier', v_tx.cashier,
    'cashierUsername', v_tx.cashier_username,
    'items', v_tx.items,
    'total', v_tx.total,
    'cash', v_tx.cash,
    'change', v_tx.change_amount,
    'voided', v_tx.voided,
    'voidedAt', v_tx.voided_at,
    'voidedBy', v_tx.voided_by
  );
end;
$$;

revoke all on function public.rpc_checkout(text, text, integer, jsonb) from public, anon, authenticated;
grant execute on function public.rpc_checkout(text, text, integer, jsonb) to service_role;

revoke all on function public.rpc_void_transaction(text, text) from public, anon, authenticated;
grant execute on function public.rpc_void_transaction(text, text) to service_role;

-- =====================================================================
-- Seed Data Awal (hanya disisipkan jika belum ada)
-- Password bawaan: Admin = 789789 | Sabrina, Puput, Lilik = 123456
-- (Otomatis ditingkatkan ke salted scrypt saat login pertama)
-- =====================================================================
insert into public.app_users (id, username, name, role, password_hash) values
  ('u1', 'Admin',   'Admin',   'admin', 'a90c9e0ab83dd07211535d6df16f0fce339ca973e6a19736b4923d9ff471c436'),
  ('u2', 'Sabrina', 'Sabrina', 'kasir', '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56'),
  ('u3', 'Puput',   'Puput',   'kasir', '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56'),
  ('u4', 'Lilik',   'Lilik',   'kasir', '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56')
on conflict (id) do nothing;

insert into public.store_settings (id, name, address, phone, note) values
  (1, 'Toko Sembako Berkah', 'Jl. Pasar Baru No. 12, Bandung', '0812-3456-7890', 'Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan.')
on conflict (id) do nothing;

insert into public.products (id, name, unit, category, price, stock, sort_order) values
  ('p1',  'Beras Premium',     '5 kg',      'Pokok',           78000, 18,  1),
  ('p2',  'Beras Medium',      '5 kg',      'Pokok',           68000, 24,  2),
  ('p3',  'Gula Pasir',        '1 kg',      'Pokok',           18000, 30,  3),
  ('p4',  'Tepung Terigu',     '1 kg',      'Pokok',           13000, 20,  4),
  ('p5',  'Telur Ayam',        '1 kg',      'Pokok',           30000, 12,  5),
  ('p6',  'Minyak Goreng',     '1 L',       'Bumbu & Minyak',  19000, 25,  6),
  ('p7',  'Minyak Goreng',     '2 L',       'Bumbu & Minyak',  37000, 14,  7),
  ('p8',  'Garam Dapur',       '250 g',     'Bumbu & Minyak',   4000, 35,  8),
  ('p9',  'Kecap Manis',       '520 ml',    'Bumbu & Minyak',  24000, 16,  9),
  ('p10', 'Bawang Merah',      '250 g',     'Bumbu & Minyak',  12000, 10, 10),
  ('p11', 'Bawang Putih',      '250 g',     'Bumbu & Minyak',  10000, 10, 11),
  ('p12', 'Kopi Bubuk',        '165 g',     'Minuman',         15000, 22, 12),
  ('p13', 'Teh Celup',         'isi 25',    'Minuman',          7500, 28, 13),
  ('p14', 'Susu Kental Manis', '370 g',     'Minuman',         13500, 18, 14),
  ('p15', 'Air Mineral',       '600 ml',    'Minuman',          4000, 48, 15),
  ('p16', 'Mie Instan Goreng', '1 bungkus', 'Instan & Kaleng',  3500, 60, 16),
  ('p17', 'Mie Instan Kuah',   '1 bungkus', 'Instan & Kaleng',  3200, 50, 17),
  ('p18', 'Sarden Kaleng',     '425 g',     'Instan & Kaleng', 23000,  5, 18),
  ('p19', 'Sabun Cuci Piring', '800 ml',    'Rumah Tangga',    16000, 15, 19),
  ('p20', 'Deterjen Bubuk',    '800 g',     'Rumah Tangga',    22000,  4, 20)
on conflict (id) do nothing;
