create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('administrator','manager','staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_settings (
  id smallint primary key default 1 check (id=1),
  business_name text not null default 'Chohan Garments',
  address text not null default 'Kalay Mandi Chowk, Haram Gate, Multan',
  currency text not null default 'PKR',
  timezone text not null default 'Asia/Karachi',
  date_format text not null default 'DD/MM/YYYY',
  logo_url text,
  updated_at timestamptz not null default now()
);
insert into public.business_settings(id) values(1) on conflict(id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  supplier_code text unique,
  name text not null,
  contact_person text,
  phone text,
  whatsapp text,
  address text,
  city text,
  location text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null unique,
  category_id uuid references public.categories(id),
  description text,
  size text,
  color text,
  brand text,
  unit text not null default 'piece',
  default_purchase_price bigint not null default 0,
  default_selling_price bigint not null default 0,
  minimum_stock integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_name text not null,
  sku text unique,
  stock_quantity integer not null default 0,
  purchase_price bigint,
  selling_price bigint,
  unique(product_id,variant_name)
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  supplier_id uuid not null references public.suppliers(id),
  purchase_date timestamptz not null default now(),
  delivery_location text,
  notes text,
  status text not null default 'draft' check(status in ('draft','posted','cancelled')),
  bill_amount bigint not null default 0 check(bill_amount>=0),
  bilty_amount bigint not null default 0 check(bilty_amount>=0),
  total_product_amount bigint not null default 0 check(total_product_amount>=0),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid references public.product_variants(id),
  quantity integer not null check(quantity>0),
  unit_price bigint not null check(unit_price>=0),
  line_total bigint generated always as (quantity*unit_price) stored
);

create table if not exists public.purchase_documents (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  document_type text not null check(document_type in ('bill','bilty','other')),
  file_path text not null,
  file_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_payments (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id),
  supplier_id uuid not null references public.suppliers(id),
  payment_type text not null check(payment_type in ('bill','bilty')),
  amount bigint not null check(amount>0),
  payment_date timestamptz not null default now(),
  method text not null,
  reference_no text,
  notes text,
  status text not null default 'active' check(status in ('active','reversed')),
  reversal_reason text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  customer_id uuid references public.customers(id),
  sale_date timestamptz not null default now(),
  subtotal bigint not null default 0,
  discount bigint not null default 0,
  grand_total bigint not null default 0,
  amount_received bigint not null default 0,
  payment_method text,
  notes text,
  status text not null default 'draft' check(status in ('draft','posted','cancelled')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid references public.product_variants(id),
  quantity integer not null check(quantity>0),
  unit_price bigint not null check(unit_price>=0),
  discount bigint not null default 0,
  line_total bigint generated always as (quantity*unit_price-discount) stored
);

create table if not exists public.customer_payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  sale_id uuid references public.sales(id),
  amount bigint not null check(amount>0),
  payment_date timestamptz not null default now(),
  method text not null,
  reference_no text,
  notes text,
  status text not null default 'active',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  variant_id uuid references public.product_variants(id),
  movement_type text not null check(movement_type in ('purchase_in','sale_out','manual_adjustment','returned_stock','damaged_stock','reversal','other')),
  quantity integer not null,
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  variant_id uuid references public.product_variants(id),
  adjustment_quantity integer not null,
  reason text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  action text not null,
  table_name text not null,
  record_id uuid,
  previous_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'light' check(theme in ('light','dark')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_suppliers_name on public.suppliers using gin(to_tsvector('simple', coalesce(name,'')));
create index if not exists idx_products_sku on public.products(sku);
create index if not exists idx_purchases_supplier_date on public.purchases(supplier_id,purchase_date desc);
create index if not exists idx_sales_date on public.sales(sale_date desc);
create index if not exists idx_stock_movements_product on public.stock_movements(product_id,created_at desc);

alter table public.profiles enable row level security;
alter table public.business_settings enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.purchase_documents enable row level security;
alter table public.purchase_payments enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.customer_payments enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.audit_logs enable row level security;
alter table public.user_preferences enable row level security;

create or replace function public.is_authenticated() returns boolean language sql stable as $$
  select auth.role() = 'authenticated'
$$;

create or replace function public.is_administrator() returns boolean language sql security definer stable as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='administrator' and is_active)
$$;

do $$ declare t text; begin
  foreach t in array array['categories','suppliers','customers','products','product_variants','purchases','purchase_items','purchase_documents','purchase_payments','sales','sale_items','customer_payments','stock_movements','stock_adjustments','business_settings','audit_logs','profiles','user_preferences'] loop
    execute format('drop policy if exists authenticated_%I on public.%I', t, t);
    execute format('create policy authenticated_%I on public.%I for all to authenticated using (public.is_authenticated()) with check (public.is_authenticated())', t, t);
  end loop;
end $$;

insert into storage.buckets(id,name,public) values('chohan-documents','chohan-documents',false) on conflict(id) do nothing;
