-- PanlaTEC RFQ database: run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;
create table if not exists public.rfq_requests (
  id uuid primary key default gen_random_uuid(),
  request_token uuid not null unique,
  received_at timestamptz not null default now(),
  company text not null check (char_length(company) between 1 and 200),
  contact text not null check (char_length(contact) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  phone text not null default '',
  service text not null check (service in ('Basic', 'Standard', 'Premium')),
  part text not null default '',
  qty bigint check (qty is null or qty > 0),
  due date,
  detail text not null check (char_length(detail) between 1 and 3000),
  email_status text not null default 'Pending' check (email_status in ('Pending','Sent','Failed')),
  quotation_status text not null default 'New' check (quotation_status in ('New','Reviewing','Quoted','Won','Lost','Closed')),
  quoted_amount_thb numeric(14,2) check (quoted_amount_thb is null or quoted_amount_thb >= 0),
  follow_up_date date,
  internal_notes text not null default ''
);
create index if not exists rfq_received_at_idx on public.rfq_requests(received_at desc);
create index if not exists rfq_quotation_status_idx on public.rfq_requests(quotation_status);
alter table public.rfq_requests enable row level security;
-- Intentionally NO RLS policy for anon/authenticated clients. Only a trusted
-- Edge Function with server-side secret key may insert/read RFQ customer data.
revoke all on table public.rfq_requests from anon, authenticated;
