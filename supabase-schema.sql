-- ============================================================
-- CoffeeTracker — Supabase Schema
-- Run this entire script in the Supabase SQL Editor.
-- ============================================================

-- ── 1. COFFEE LOGS TABLE ────────────────────────────────────

create table if not exists public.coffee_logs (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null,          -- e.g. "Oat Latte"
  roast       text        not null,          -- e.g. "Light / Medium / Dark"
  notes       text,                          -- tasting notes (optional)
  rating      smallint    check (rating between 1 and 5),
  image_url   text,                          -- path in Storage bucket
  created_at  timestamptz not null default now()
);

-- ── 2. ROW-LEVEL SECURITY ───────────────────────────────────

alter table public.coffee_logs enable row level security;

-- Anonymous users can READ all rows
create policy "anon_read"
  on public.coffee_logs
  for select
  to anon
  using (true);

-- Authenticated (admin) users have FULL access
create policy "admin_all"
  on public.coffee_logs
  for all
  to authenticated
  using (true)
  with check (true);

-- ── 3. STORAGE BUCKET ───────────────────────────────────────

-- Create a public bucket called "coffee-images"
insert into storage.buckets (id, name, public)
values ('coffee-images', 'coffee-images', true)
on conflict (id) do nothing;

-- ── 4. STORAGE RLS POLICIES ─────────────────────────────────

-- Anonymous users can view (download) any object
create policy "anon_storage_read"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'coffee-images');

-- Authenticated (admin) users can upload, update, and delete
create policy "admin_storage_insert"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'coffee-images');

create policy "admin_storage_update"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'coffee-images');

create policy "admin_storage_delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'coffee-images');
