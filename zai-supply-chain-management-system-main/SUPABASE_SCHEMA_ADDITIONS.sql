-- ============================================================
-- SCHEMA ADDITIONS — run in Supabase SQL Editor
-- Your existing tables (profiles, tables, products, product_variants,
-- customer_reservations, audit_logs) already exist and are untouched.
-- This only adds what POS / Inventory / Sales / Analytics need,
-- following the same naming style already used in this project.
-- ============================================================

-- STOCK MONITORING — tracked per product (not per variant, to keep
-- this simple; if you need per-variant stock later, add a variant_id
-- column and update Inventory.jsx / POS.jsx accordingly)
--
-- NOTE: product_id is `bigint` here, not `uuid` — your products.id
-- column is a bigint identity column (Supabase's Table Editor default),
-- not a uuid. If you get a "foreign key ... incompatible types" error
-- again, run this first to check what type your products.id actually is:
--   select column_name, data_type from information_schema.columns
--   where table_name = 'products' and column_name = 'id';
-- and change `bigint` below to match.
create table public.stock_monitoring (
  id uuid primary key default gen_random_uuid(),
  product_id bigint references public.products(id) on delete cascade,
  quantity int default 0,
  reorder_level int default 10,
  last_updated timestamptz default now()
);
alter table public.stock_monitoring enable row level security;
create policy "Staff/owner can manage stock" on public.stock_monitoring
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('staff','owner'))
  );
create policy "Anyone can view stock" on public.stock_monitoring
  for select using (true);

-- Seed a stock row for every existing product that doesn't have one yet
insert into public.stock_monitoring (product_id, quantity, reorder_level)
select id, 50, 10 from public.products
where id not in (select product_id from public.stock_monitoring);

-- SALES TRANSACTIONS — POS transactions rung up by staff
create table public.sales_transactions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references public.profiles(id) on delete set null,
  items jsonb,                -- array of { id, product_name, variant_name, price, qty }
  total_amount numeric(10,2) default 0,
  payment_method text check (payment_method in ('Cash','GCash')),
  created_at timestamptz default now()
);
alter table public.sales_transactions enable row level security;
create policy "Staff/owner can manage sales" on public.sales_transactions
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('staff','owner'))
  );

-- ============================================================
-- ROLE VALUES
-- ============================================================
-- SignUp.jsx already sets new accounts to role = 'user'. This admin
-- section checks for role in ('staff','owner') — set those manually
-- in the Supabase table editor for whichever accounts need admin
-- access, e.g.:
--
-- update public.profiles set role = 'owner' where email = 'you@example.com';
-- update public.profiles set role = 'staff' where email = 'staff@example.com';