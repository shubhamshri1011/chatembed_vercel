-- Optional catalog foundation for product-aware bots.
-- Import workers should upsert products in batches; chat only retrieves a few matches.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  bot_id uuid not null references public.bots(id) on delete cascade,
  external_id text not null,
  name text not null,
  description text,
  url text,
  image_url text,
  price numeric(12,2),
  currency text not null default 'INR',
  available boolean not null default true,
  attributes jsonb not null default '{}'::jsonb,
  search_vector tsvector generated always as (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(attributes::text, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bot_id, external_id)
);

create index if not exists products_bot_idx on public.products(bot_id);
create index if not exists products_price_idx on public.products(bot_id, price);
create index if not exists products_attributes_idx on public.products using gin(attributes);
create index if not exists products_search_idx on public.products using gin(search_vector);

alter table public.products enable row level security;
drop policy if exists "products workspace access" on public.products;
create policy "products workspace access"
on public.products for all
using (exists (select 1 from public.workspace_members wm where wm.workspace_id = products.workspace_id and wm.user_id = auth.uid()))
with check (exists (select 1 from public.workspace_members wm where wm.workspace_id = products.workspace_id and wm.user_id = auth.uid()));
