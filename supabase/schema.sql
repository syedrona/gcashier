-- =====================================================================
-- Kasir Toko Sembako Budi Mulya (gcashier) — Skema Database Supabase
-- Jalankan file ini 1x di Supabase Dashboard -> SQL Editor -> Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- 1. Tabel Pengguna (hak akses berbasis fitur)
create table if not exists public.app_users (
  id text primary key,
  username text not null,
  name text not null,
  role text not null default 'kasir' check (role in ('admin', 'kasir')),
  features jsonb not null default '["beranda","pantauan","kasir","riwayat","produk"]'::jsonb,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists app_users_username_lower_uidx
  on public.app_users (lower(username));

-- 2. Tabel Produk (stok disimpan dalam satuan dasar)
create table if not exists public.products (
  id text primary key,
  name text not null,
  unit text not null default '',
  category text not null default 'Lainnya',
  price integer not null default 0 check (price >= 0),
  stock numeric not null default 0 check (stock >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Tabel Satuan Terhubung per Produk (mis. bungkus isi 1, kardus isi 20)
create table if not exists public.product_units (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  unit text not null default '',
  price integer not null default 0 check (price >= 0),
  conversion integer not null default 1 check (conversion >= 1),
  is_base boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists product_units_product_id_idx
  on public.product_units (product_id);

-- 4. Tabel Pengaturan Toko (1 baris singleton id = 1)
create table if not exists public.store_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  address text not null default '',
  phone text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now()
);

-- 5. Tabel Counter Nomor Struk Harian
create table if not exists public.invoice_counters (
  day text primary key,
  seq integer not null default 0
);

-- 6. Tabel Riwayat Transaksi
create table if not exists public.transactions (
  no text primary key,
  created_at timestamptz not null default now(),
  cashier text not null default '',
  cashier_username text not null default '',
  buyer text not null default '',
  items jsonb not null default '[]'::jsonb,
  discount integer not null default 0 check (discount >= 0),
  total integer not null check (total >= 0),
  cash integer not null check (cash >= 0),
  change_amount integer not null check (change_amount >= 0),
  voided boolean not null default false,
  voided_at timestamptz,
  voided_by text
);

create index if not exists transactions_created_at_idx
  on public.transactions (created_at desc);

-- 7. Tabel Log Login (legacy, dipertahankan untuk kompatibilitas)
create table if not exists public.login_logs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id text,
  username text not null,
  name text not null default '',
  role text not null default '',
  event text not null check (event in ('login_success', 'login_failed', 'logout')),
  ip text not null default '',
  user_agent text not null default ''
);

create index if not exists login_logs_created_at_idx
  on public.login_logs (created_at desc);

-- 8. Tabel Log Aktivitas Terpadu (login, produk, pembelian, transaksi, pengguna, pengaturan)
create table if not exists public.activity_logs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id text,
  username text not null default '',
  name text not null default '',
  category text not null default 'auth' check (category in ('auth', 'product', 'purchase', 'transaction', 'user', 'settings')),
  action text not null,
  summary text not null default '',
  details jsonb not null default '{}'::jsonb,
  ip text not null default '',
  user_agent text not null default ''
);

create index if not exists activity_logs_created_at_idx
  on public.activity_logs (created_at desc);

create index if not exists activity_logs_category_created_at_idx
  on public.activity_logs (category, created_at desc);

-- 9. Tabel Pembelian (kulakan / stok masuk dari supplier, mendukung multi-item per faktur)
create table if not exists public.purchases (
  id text primary key,
  batch_id text not null default '',
  invoice_no text not null default '',
  created_at timestamptz not null default now(),
  buyer_id text,
  buyer_name text not null default '',
  buyer_username text not null default '',
  supplier text not null,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  unit_id text,
  unit text not null default '',
  category text not null default 'Lainnya',
  qty numeric not null check (qty > 0),
  conversion integer not null default 1 check (conversion >= 1),
  added_base_stock numeric not null check (added_base_stock > 0),
  sell_price integer not null default 0 check (sell_price >= 0),
  cost integer not null default 0 check (cost >= 0),
  is_new_product boolean not null default false,
  note text not null default ''
);

create index if not exists purchases_created_at_idx
  on public.purchases (created_at desc);

create index if not exists purchases_product_id_idx
  on public.purchases (product_id);

create index if not exists purchases_batch_id_idx
  on public.purchases (batch_id);

create index if not exists purchases_invoice_no_idx
  on public.purchases (invoice_no);

-- =====================================================================
-- Row Level Security (RLS)
-- Hanya server Vercel dengan SUPABASE_SECRET_KEY (service_role) yang mengakses data.
-- =====================================================================
alter table public.app_users enable row level security;
alter table public.products enable row level security;
alter table public.product_units enable row level security;
alter table public.store_settings enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.transactions enable row level security;
alter table public.login_logs enable row level security;
alter table public.activity_logs enable row level security;
alter table public.purchases enable row level security;

-- =====================================================================
-- RPC Atomik: Checkout (mendukung multi-satuan terhubung)
-- =====================================================================
create or replace function public.rpc_checkout(
  p_cashier text,
  p_cashier_username text,
  p_cash integer,
  p_items jsonb,
  p_buyer text default '',
  p_discount integer default 0
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_prod_lock record;
  v_line record;
  v_prod public.products%rowtype;
  v_unit public.product_units%rowtype;
  v_items jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_total integer := 0;
  v_line_total integer;
  v_display_name text;
  v_day text;
  v_seq integer;
  v_no text;
  v_tx public.transactions%rowtype;
  v_resolved jsonb := '[]'::jsonb;
  v_needed numeric;
  v_elem jsonb;
  v_pid text;
  v_uid text;
  v_qty numeric;
  v_idx integer := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_idx := v_idx + 1;
    v_pid := nullif(trim(coalesce(v_elem->>'id', '')), '');
    v_uid := nullif(trim(coalesce(v_elem->>'unitId', '')), '');
    v_qty := round(coalesce((v_elem->>'qty')::numeric, 0), 3);

    if v_pid is null or v_qty <= 0 then
      raise exception 'INVALID_ITEM';
    end if;

    if v_uid is not null then
      select * into v_unit
      from public.product_units
      where id = v_uid and product_id = v_pid;
      if not found then
        raise exception 'UNIT_NOT_FOUND:%', v_uid;
      end if;
    else
      select * into v_unit
      from public.product_units
      where product_id = v_pid
      order by is_base desc, sort_order asc, id asc
      limit 1;
      if not found then
        select * into v_prod from public.products where id = v_pid;
        if not found then
          raise exception 'PRODUCT_NOT_FOUND:%', v_pid;
        end if;
        v_unit.id := 'pu_' || v_prod.id || '_base';
        v_unit.product_id := v_prod.id;
        v_unit.unit := v_prod.unit;
        v_unit.price := v_prod.price;
        v_unit.conversion := 1;
      end if;
    end if;

    if coalesce(v_unit.conversion, 1) > 1 and v_qty <> trunc(v_qty) then
      select * into v_prod from public.products where id = v_pid;
      raise exception 'INTEGER_QTY_REQUIRED:%:%', coalesce(v_prod.name, v_pid), coalesce(v_unit.unit, '');
    end if;

    if coalesce(v_unit.price, 0) <= 0 then
      select * into v_prod from public.products where id = v_pid;
      raise exception 'PRICE_NOT_SET:%', coalesce(v_prod.name, v_pid);
    end if;

    v_resolved := v_resolved || jsonb_build_array(jsonb_build_object(
      'ord', v_idx,
      'product_id', v_pid,
      'unit_id', v_unit.id,
      'unit', v_unit.unit,
      'price', v_unit.price,
      'conversion', v_unit.conversion,
      'qty', v_qty
    ));
  end loop;

  for v_prod_lock in
    select
      elem->>'product_id' as product_id,
      round(sum((elem->>'qty')::numeric * (elem->>'conversion')::numeric), 3) as base_needed
    from jsonb_array_elements(v_resolved) as elem
    group by elem->>'product_id'
    order by elem->>'product_id'
  loop
    select * into v_prod
    from public.products
    where id = v_prod_lock.product_id
    for update;

    if not found then
      raise exception 'PRODUCT_NOT_FOUND:%', v_prod_lock.product_id;
    end if;

    v_needed := v_prod_lock.base_needed;
    if v_prod.stock < v_needed then
      raise exception 'INSUFFICIENT_STOCK:%:%', v_prod.name, trim_scale(v_prod.stock);
    end if;

    update public.products
    set stock = trim_scale(round(stock - v_needed, 3))
    where id = v_prod.id;
  end loop;

  for v_line in
    select
      elem->>'product_id' as product_id,
      elem->>'unit_id' as unit_id,
      elem->>'unit' as unit,
      (elem->>'price')::integer as price,
      (elem->>'conversion')::integer as conversion,
      trim_scale(round(sum((elem->>'qty')::numeric), 3)) as qty,
      min((elem->>'ord')::integer) as first_ord
    from jsonb_array_elements(v_resolved) as elem
    group by elem->>'product_id', elem->>'unit_id', elem->>'unit', (elem->>'price')::integer, (elem->>'conversion')::integer
    order by first_ord asc
  loop
    select * into v_prod from public.products where id = v_line.product_id;
    v_line_total := round(v_line.price * v_line.qty)::integer;
    v_subtotal := v_subtotal + v_line_total;
    v_display_name := case
      when coalesce(v_line.unit, '') <> '' then v_prod.name || ' ' || replace(v_line.unit, ' ', chr(160))
      else v_prod.name
    end;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_prod.id,
      'unitId', v_line.unit_id,
      'productName', v_prod.name,
      'unit', coalesce(v_line.unit, ''),
      'conversion', v_line.conversion,
      'name', v_display_name,
      'qty', v_line.qty,
      'price', v_line.price,
      'total', v_line_total
    ));
  end loop;

  v_discount := least(greatest(coalesce(p_discount, 0), 0), v_subtotal);
  v_total := v_subtotal - v_discount;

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
    no, cashier, cashier_username, buyer, items, discount, total, cash, change_amount, voided
  ) values (
    v_no,
    coalesce(p_cashier, ''),
    coalesce(p_cashier_username, ''),
    coalesce(trim(p_buyer), ''),
    v_items,
    v_discount,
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
    'buyer', v_tx.buyer,
    'items', v_tx.items,
    'subtotal', v_tx.total + v_tx.discount,
    'discount', v_tx.discount,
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
-- RPC Atomik: Void Transaksi (kembalikan stok sesuai konversi satuan)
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
  v_qty numeric;
  v_conv numeric;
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
    v_qty := round(coalesce((v_item->>'qty')::numeric, 0), 3);
    v_conv := greatest(1, coalesce((v_item->>'conversion')::numeric, 1));
    if v_pid is not null and v_qty > 0 then
      update public.products
      set stock = trim_scale(round(stock + (v_qty * v_conv), 3))
      where id = v_pid;
    end if;
  end loop;

  return jsonb_build_object(
    'no', v_tx.no,
    'date', v_tx.created_at,
    'cashier', v_tx.cashier,
    'cashierUsername', v_tx.cashier_username,
    'buyer', v_tx.buyer,
    'items', v_tx.items,
    'subtotal', v_tx.total + v_tx.discount,
    'discount', v_tx.discount,
    'total', v_tx.total,
    'cash', v_tx.cash,
    'change', v_tx.change_amount,
    'voided', v_tx.voided,
    'voidedAt', v_tx.voided_at,
    'voidedBy', v_tx.voided_by
  );
end;
$$;

revoke all on function public.rpc_checkout(text, text, integer, jsonb, text, integer) from public, anon, authenticated;
grant execute on function public.rpc_checkout(text, text, integer, jsonb, text, integer) to service_role;

revoke all on function public.rpc_void_transaction(text, text) from public, anon, authenticated;
grant execute on function public.rpc_void_transaction(text, text) to service_role;

-- =====================================================================
-- Seed Data Awal
-- =====================================================================
insert into public.app_users (id, username, name, role, features, password_hash) values
  ('u1', 'Admin',   'Admin',   'admin', '["beranda","pantauan","pembelian","kasir","riwayat","produk","pengguna","pengaturan"]'::jsonb, 'a90c9e0ab83dd07211535d6df16f0fce339ca973e6a19736b4923d9ff471c436'),
  ('u2', 'Sabrina', 'Sabrina', 'kasir', '["beranda","pantauan","kasir","riwayat","produk"]'::jsonb, '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56'),
  ('u3', 'Puput',   'Puput',   'kasir', '["beranda","pantauan","kasir","riwayat","produk"]'::jsonb, '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56'),
  ('u4', 'Lilik',   'Lilik',   'kasir', '["beranda","pantauan","kasir","riwayat","produk"]'::jsonb, '816a73037c694756ade00b0aae50cc22e09cbc846b0e44e7863ab38ac24e4a56')
on conflict (id) do nothing;

insert into public.store_settings (id, name, address, phone, note) values
  (1, 'Toko Sembako Budi Mulya', 'Jl. Pasar Baru No. 12, Bandung', '0812-3456-7890', 'Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan.')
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

insert into public.product_units (id, product_id, unit, price, conversion, is_base, sort_order)
select 'pu_' || p.id || '_base', p.id, p.unit, p.price, 1, true, 0
from public.products p
on conflict (id) do nothing;
