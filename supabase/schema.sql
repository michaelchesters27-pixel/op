create extension if not exists pgcrypto;

create table if not exists public.bridge_trade_ideas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null default 'scanner',
  scanner_trade_id text,
  symbol text not null default 'XAUUSD',
  side text not null check (side in ('BUY','SELL')),
  entry_price numeric not null,
  stop_loss numeric not null,
  take_profit numeric not null,
  rr numeric,
  lot_mode text not null default 'EA_CONTROLLED',
  suggested_lot numeric,
  max_spread_points numeric,
  confidence numeric,
  notes text,
  status text not null default 'PENDING' check (status in ('PENDING','SEEN','ACCEPTED','REJECTED','EXECUTING','EXECUTED','ERROR','CANCELLED','EXPIRED')),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  seen_at timestamptz,
  accepted_at timestamptz,
  rejected_at timestamptz,
  executed_at timestamptz,
  broker_ticket text,
  executed_price numeric,
  executed_lot numeric,
  error_message text
);

create index if not exists bridge_trade_ideas_status_idx on public.bridge_trade_ideas(status);
create index if not exists bridge_trade_ideas_created_idx on public.bridge_trade_ideas(created_at desc);
create index if not exists bridge_trade_ideas_symbol_status_idx on public.bridge_trade_ideas(symbol,status);

alter table public.bridge_trade_ideas enable row level security;

drop policy if exists "bridge server only" on public.bridge_trade_ideas;
create policy "bridge server only"
on public.bridge_trade_ideas
for all
to service_role
using (true)
with check (true);

create table if not exists public.bridge_settings (
  id int primary key default 1,
  auto_enabled boolean not null default false,
  rr numeric not null default 1.0 check (rr >= 0.5 and rr <= 1.1),
  stop_distance numeric not null default 5.0 check (stop_distance >= 0.5 and stop_distance <= 50),
  updated_at timestamptz not null default now()
);

insert into public.bridge_settings (id, auto_enabled, rr, stop_distance)
values (1, false, 1.0, 5.0)
on conflict (id) do nothing;

alter table public.bridge_settings enable row level security;

drop policy if exists "bridge settings server only" on public.bridge_settings;
create policy "bridge settings server only"
on public.bridge_settings
for all
to service_role
using (true)
with check (true);
