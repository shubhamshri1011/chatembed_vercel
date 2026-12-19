-- EmbedEase core schema
-- Created on April 18, 2026 for the Next.js rebuild.
-- Run this in the Supabase SQL editor after creating a fresh project.

create extension if not exists "pgcrypto";
create extension if not exists vector;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text unique,
  plan_key text not null default 'starter',
  billing_status text not null default 'trialing',
  monthly_conversation_limit integer not null default 500,
  brand_name text,
  brand_domain text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.bots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text,
  website_url text,
  welcome_message text not null default 'Hi! How can I help you today?',
  fallback_message text,
  system_prompt text not null default 'You are a helpful support assistant.',
  primary_color text not null default '#2c7bff',
  accent_color text not null default '#7bdcff',
  avatar_url text,
  widget_position text not null default 'right',
  widget_state text not null default 'draft',
  lead_capture_enabled boolean not null default false,
  human_handoff_email text,
  show_branding boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  bot_id uuid not null references public.bots(id) on delete cascade,
  source_type text not null,
  title text not null,
  source_url text,
  storage_path text,
  status text not null default 'queued',
  checksum text,
  last_synced_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.knowledge_sources(id) on delete cascade,
  bot_id uuid not null references public.bots(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  token_count integer,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  bot_id uuid not null references public.bots(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  session_id text not null,
  visitor_name text,
  visitor_email text,
  visitor_phone text,
  source_page text,
  started_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'active'
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null,
  content text not null,
  source_ids uuid[] not null default '{}'::uuid[],
  token_count integer,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  bot_id uuid not null references public.bots(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  name text,
  email text,
  phone text,
  notes text,
  status text not null default 'new',
  score integer not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  provider text not null default 'razorpay',
  provider_customer_id text,
  provider_plan_id text,
  provider_subscription_id text,
  status text not null default 'inactive',
  currency text not null default 'INR',
  unit_amount integer,
  billing_interval text,
  next_billing_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  bot_id uuid references public.bots(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  event_type text not null,
  quantity integer not null default 1,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  workspace_slug text;
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  workspace_slug := regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9]+', '-', 'g');

  insert into public.workspaces (
    owner_user_id,
    name,
    slug,
    brand_name
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)) || '''s Workspace',
    workspace_slug || '-' || substr(new.id::text, 1, 8),
    'EmbedEase'
  )
  returning id into workspace_slug;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (workspace_slug::uuid, new.id, 'owner')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create index if not exists bots_workspace_idx on public.bots(workspace_id);
create index if not exists sources_bot_idx on public.knowledge_sources(bot_id);
create index if not exists chunks_bot_idx on public.knowledge_chunks(bot_id);
create index if not exists conversations_workspace_idx on public.conversations(workspace_id);
create index if not exists messages_conversation_idx on public.messages(conversation_id);
create index if not exists leads_workspace_idx on public.leads(workspace_id);
create index if not exists usage_workspace_idx on public.usage_events(workspace_id, occurred_at desc);

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.bots enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.leads enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_events enable row level security;

create policy "profiles select self"
on public.profiles for select
using (auth.uid() = id);

create policy "profiles update self"
on public.profiles for update
using (auth.uid() = id);

create policy "workspace member access"
on public.workspaces for select
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = id and wm.user_id = auth.uid()
  )
);

create policy "workspace owner update"
on public.workspaces for update
using (owner_user_id = auth.uid());

create policy "workspace members select own"
on public.workspace_members for select
using (user_id = auth.uid());

create policy "bots workspace access"
on public.bots for all
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = bots.workspace_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = bots.workspace_id and wm.user_id = auth.uid()
  )
);

create policy "sources workspace access"
on public.knowledge_sources for all
using (
  exists (
    select 1
    from public.bots b
    join public.workspace_members wm on wm.workspace_id = b.workspace_id
    where b.id = knowledge_sources.bot_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.bots b
    join public.workspace_members wm on wm.workspace_id = b.workspace_id
    where b.id = knowledge_sources.bot_id and wm.user_id = auth.uid()
  )
);

create policy "chunks workspace access"
on public.knowledge_chunks for all
using (
  exists (
    select 1
    from public.bots b
    join public.workspace_members wm on wm.workspace_id = b.workspace_id
    where b.id = knowledge_chunks.bot_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.bots b
    join public.workspace_members wm on wm.workspace_id = b.workspace_id
    where b.id = knowledge_chunks.bot_id and wm.user_id = auth.uid()
  )
);

create policy "conversations workspace access"
on public.conversations for all
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = conversations.workspace_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = conversations.workspace_id and wm.user_id = auth.uid()
  )
);

create policy "messages conversation access"
on public.messages for all
using (
  exists (
    select 1
    from public.conversations c
    join public.workspace_members wm on wm.workspace_id = c.workspace_id
    where c.id = messages.conversation_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.conversations c
    join public.workspace_members wm on wm.workspace_id = c.workspace_id
    where c.id = messages.conversation_id and wm.user_id = auth.uid()
  )
);

create policy "leads workspace access"
on public.leads for all
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = leads.workspace_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = leads.workspace_id and wm.user_id = auth.uid()
  )
);

create policy "subscriptions workspace access"
on public.subscriptions for all
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = subscriptions.workspace_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = subscriptions.workspace_id and wm.user_id = auth.uid()
  )
);

create policy "usage workspace access"
on public.usage_events for all
using (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = usage_events.workspace_id and wm.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = usage_events.workspace_id and wm.user_id = auth.uid()
  )
);
