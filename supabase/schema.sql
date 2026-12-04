-- ============================================================================
-- Te Saliste con la Tuya - Esquema de Base de Datos (Supabase / PostgreSQL)
-- Pegar completo en el SQL Editor de Supabase y ejecutar.
-- ============================================================================

-- 1. Productos / Stock
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  code text,
  name text not null,
  category text not null default 'General',
  size text,
  color text,
  price numeric(12, 2) not null default 0 check (price >= 0),
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 2 check (min_stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Clientes (Cuenta Corriente / Fiado)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  notes text,
  balance numeric(12, 2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Ventas
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_number bigserial unique,
  client_id uuid references public.clients(id) on delete set null,
  customer_name text,
  payment_method text not null check (payment_method in ('efectivo', 'transferencia', 'tarjeta', 'cuenta_corriente')),
  total numeric(12, 2) not null default 0 check (total >= 0),
  notes text,
  created_at timestamptz not null default now()
);

-- 4. Detalle de Ventas
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text,
  color text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  subtotal numeric(12, 2) not null check (subtotal >= 0)
);

-- 5. Movimientos de Cuenta Corriente (cargos por venta fiada y pagos)
create table if not exists public.account_movements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  sale_id uuid references public.sales(id) on delete set null,
  type text not null check (type in ('cargo', 'pago')),
  amount numeric(12, 2) not null check (amount > 0),
  description text,
  created_at timestamptz not null default now()
);

-- 6. Caja: Ingresos y Egresos
create table if not exists public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('ingreso', 'egreso')),
  category text not null default 'General',
  amount numeric(12, 2) not null check (amount > 0),
  payment_method text not null default 'efectivo',
  description text,
  sale_id uuid references public.sales(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Índices
create index if not exists idx_products_active on public.products(active);
create index if not exists idx_products_name on public.products(name);
create index if not exists idx_products_code on public.products(code);
create index if not exists idx_sales_created_at on public.sales(created_at desc);
create index if not exists idx_sale_items_sale_id on public.sale_items(sale_id);
create index if not exists idx_account_movements_client_id on public.account_movements(client_id, created_at desc);
create index if not exists idx_cash_movements_created_at on public.cash_movements(created_at desc);

-- Trigger para updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_clients_updated_at on public.clients;
create trigger trg_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- Políticas RLS (abiertas para MVP; si luego activás Supabase Auth se restringen a authenticated)
alter table public.products enable row level security;
alter table public.clients enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.account_movements enable row level security;
alter table public.cash_movements enable row level security;

drop policy if exists "allow_all_products" on public.products;
create policy "allow_all_products" on public.products for all using (true) with check (true);

drop policy if exists "allow_all_clients" on public.clients;
create policy "allow_all_clients" on public.clients for all using (true) with check (true);

drop policy if exists "allow_all_sales" on public.sales;
create policy "allow_all_sales" on public.sales for all using (true) with check (true);

drop policy if exists "allow_all_sale_items" on public.sale_items;
create policy "allow_all_sale_items" on public.sale_items for all using (true) with check (true);

drop policy if exists "allow_all_account_movements" on public.account_movements;
create policy "allow_all_account_movements" on public.account_movements for all using (true) with check (true);

drop policy if exists "allow_all_cash_movements" on public.cash_movements;
create policy "allow_all_cash_movements" on public.cash_movements for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
