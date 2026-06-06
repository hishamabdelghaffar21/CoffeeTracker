-- ============================================================
-- CoffeeTracker — Schema Update
-- Run this in your Supabase SQL Editor.
-- Safe to run multiple times (IF NOT EXISTS on every column).
-- Your existing data will NOT be affected.
-- ============================================================

ALTER TABLE public.coffee_logs
  ADD COLUMN IF NOT EXISTS origin             text,
  ADD COLUMN IF NOT EXISTS region             text,
  ADD COLUMN IF NOT EXISTS processing_method  text,
  ADD COLUMN IF NOT EXISTS drink_type         text,
  ADD COLUMN IF NOT EXISTS brew_location_type text,
  ADD COLUMN IF NOT EXISTS location_name      text,
  ADD COLUMN IF NOT EXISTS location_link      text;

-- ── OPTIONAL ────────────────────────────────────────────────
-- If you prefer to make `name` and `roast` optional in the DB
-- (the API route already enforces them, so this is not required):
--
-- ALTER TABLE public.coffee_logs
--   ALTER COLUMN name  DROP NOT NULL,
--   ALTER COLUMN roast DROP NOT NULL;
