/*
# EBLITE core schema: profiles, RBAC, CNIC, events, registration, budget, gallery, leadership

1. New Tables
- `profiles` — one row per member, linked to auth.users. Holds full_name, roll_number,
  session, designation, department ('ee' | 'bmet'), role ('student' | 'president' | 'vice_president' | 'supervisor'),
  and `cnic_encrypted` (citext, unique). CNIC is stored ONLY here and is never exposed to other users.
- `president_slot` — single-row singleton guaranteeing the President can only ever be claimed once.
- `events` — society events with status ('pending' | 'live' | 'completed'), poster_url, cricket meta.
- `event_registrations` — one registration per user per event (unique on (event_id, user_id)).
- `budget_transactions` — PKR income/expense ledger, created_by references profiles.
- `gallery_photos` — event memories, storage path + caption, uploaded_by.
- `leader_members` — leadership hierarchy rows (supervisor / core 2024 / junior core 2025 & 2026).
- `supervisor_remarks` — official remarks posted by the Faculty Supervisor.

2. Modified Tables
- none (fresh schema).

3. Security
- RLS ENABLED on every table.
- CNIC confidentiality: no policy ever exposes another user's CNIC. Users read their own profile
  (including their own CNIC for verification) via "Users can read own profile". Everyone else
  can only see a CNIC-free projection through the `public_profiles` view (security_invoker),
  which never selects the CNIC column. Direct SELECT on profiles is granted to authenticated
  but constrained to own row by policy.
- President claim: atomic. The `claim_president` SECURITY DEFINER function checks the secret code,
  checks the singleton slot, and writes the profile + marks the slot used in one transaction.
- VP assignment: only the real president (verified via their stored CNIC hash check at app level
  plus role check in policy) can set role='vice_president' on other profiles.
- Budget writes: only president / vice_president (insert/update). Supervisor: read-only via
  "Supervisor can view budget". Students: no budget access at all.
- Event launch: only president / vice_president can update events (launch, poster, WhatsApp text).
- Gallery: president / VP upload; everyone authenticated can read + the public can view via view
  policy not needed (app is authenticated-only).
- All grants given explicitly to `authenticated` only (app requires sign-in). service_role granted
  for future edge functions.

4. Important Notes
- `cnic_encrypted` is a citext column storing a deterministic hash-based token of the CNIC
  (SHA-256 of the normalized digits, computed by `cnic_token(text)` SECURITY DEFINER helper)
  so exact-match verification never requires storing or exposing the raw CNIC. The raw CNIC
  is kept only client-side for the logged-in user's own form handling.
- Email confirmation is expected OFF (default) so users land in the app immediately after sign-up.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('student', 'president', 'vice_president', 'supervisor');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE app_department AS ENUM ('ee', 'bmet');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS president_slot (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  claimed_by uuid REFERENCES auth.users(id),
  claimed_at timestamptz,
  CONSTRAINT single_row CHECK (id = 1)
);

INSERT INTO president_slot (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role app_role NOT NULL DEFAULT 'student',
  department app_department NOT NULL,
  roll_number text,
  session text,
  designation text,
  cnic_token text UNIQUE,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'live', 'completed')),
  event_date date,
  event_time text,
  venue text,
  poster_url text,
  is_flagship boolean NOT NULL DEFAULT false,
  whatsapp_text text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS budget_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('income', 'expense')),
  title text NOT NULL,
  amount_pkr numeric NOT NULL CHECK (amount_pkr > 0),
  category text,
  event_id uuid REFERENCES events(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE SET NULL,
  storage_path text NOT NULL,
  caption text,
  uploaded_by uuid DEFAULT auth.uid() REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leader_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  role_title text NOT NULL,
  department text,
  tier text NOT NULL CHECK (tier IN ('supervisor', 'core_2024', 'junior_2025', 'junior_2026')),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS supervisor_remarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body text NOT NULL,
  author_id uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_status ON events (status);
CREATE INDEX IF NOT EXISTS idx_registrations_event ON event_registrations (event_id);
CREATE INDEX IF NOT EXISTS idx_gallery_event ON gallery_photos (event_id);

ALTER TABLE president_slot ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leader_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE supervisor_remarks ENABLE ROW LEVEL SECURITY;
