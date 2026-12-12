/*
# Leadership wings, event banners & chief guest, notifications, QR check-ins, profile self-edit

1. Modified Tables
- `leader_members`: added `photo_url` (text) so office bearers can have real photos;
  tier check widened to add the three new society wings: 'finance' (4 slots),
  'secretariat' (3 slots), 'production' (6 slots). Placeholder "Slot Open" rows are
  seeded for each wing so the President can fill them in.
- `events`: added `banner_url` (16:9 banner image), `chief_guest_name`,
  `chief_guest_title`, `chief_guest_photo` (Mehman-e-Khasoosi fields), and the status
  check now also allows 'upcoming' (Pending / Upcoming / Live / Completed).

2. New Tables
- `notifications` — society-wide alerts (title, body, optional event link, kind),
  created automatically when an event goes live or a new event is published.
- `notification_reads` — per-user read markers (user_id + notification_id unique) so
  the bell badge shows an accurate unread count per member.
- `event_checkins` — QR Entry Pass scan results: one row per verified attendee per
  event with check-in time and who scanned it; the unique (event_id, user_id) key
  makes a second scan of the same pass fail with "already used".

3. New Functions
- `update_own_profile(p_full_name, p_roll_number, p_session, p_department, p_avatar_url)`
  — SECURITY DEFINER: lets any signed-in member edit their own name, roll number,
  session, department and avatar URL. Department must be 'ee' or 'bmet'; role and
  CNIC can never be changed through it.

4. Security (RLS + grants, all TO authenticated)
- notifications: everyone reads; president/VP insert. No updates/deletes.
- notification_reads: users read/insert/delete only their own rows.
- event_checkins: president/VP/supervisor read + insert (scan); others no access.
- leader_members photo writes flow through the existing president/VP update policy;
  column grants updated to include photo_url.
- events column grants updated to include the new banner/chief-guest columns.
- Storage: new policy lets any member upload an avatar into their own
  `avatars/<uid>/...` folder (leaders keep gallery/posters access from before).

5. Important Notes
- No existing data is removed or overwritten; wing placeholders are additive.
- The events status constraint is replaced (not dropped blindly) so existing rows
  remain valid.
*/

ALTER TABLE leader_members ADD COLUMN IF NOT EXISTS photo_url text;

ALTER TABLE leader_members DROP CONSTRAINT IF EXISTS leader_members_tier_check;
ALTER TABLE leader_members ADD CONSTRAINT leader_members_tier_check
CHECK (tier IN ('supervisor', 'core_2024', 'junior_2025', 'junior_2026', 'finance', 'secretariat', 'production'));

INSERT INTO leader_members (full_name, role_title, department, tier, sort_order) VALUES
('Slot Open', 'Finance Team Member', NULL, 'finance', 0),
('Slot Open', 'Finance Team Member', NULL, 'finance', 1),
('Slot Open', 'Finance Team Member', NULL, 'finance', 2),
('Slot Open', 'Finance Team Member', NULL, 'finance', 3),
('Slot Open', 'General Secretariat Member', NULL, 'secretariat', 0),
('Slot Open', 'General Secretariat Member', NULL, 'secretariat', 1),
('Slot Open', 'General Secretariat Member', NULL, 'secretariat', 2),
('Slot Open', 'Production Team Member', NULL, 'production', 0),
('Slot Open', 'Production Team Member', NULL, 'production', 1),
('Slot Open', 'Production Team Member', NULL, 'production', 2),
('Slot Open', 'Production Team Member', NULL, 'production', 3),
('Slot Open', 'Production Team Member', NULL, 'production', 4),
('Slot Open', 'Production Team Member', NULL, 'production', 5);

ALTER TABLE events ADD COLUMN IF NOT EXISTS banner_url text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS chief_guest_name text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS chief_guest_title text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS chief_guest_photo text;

ALTER TABLE events DROP CONSTRAINT IF EXISTS events_status_check;
ALTER TABLE events ADD CONSTRAINT events_status_check
CHECK (status IN ('pending', 'upcoming', 'live', 'completed'));

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'event_live' CHECK (kind IN ('event_live', 'event_new', 'announcement')),
  title text NOT NULL,
  body text,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, user_id)
);

CREATE TABLE IF NOT EXISTS event_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scanned_by uuid REFERENCES auth.users(id),
  checked_in_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_checkins_event ON event_checkins (event_id);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_checkins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can view notifications" ON notifications;
CREATE POLICY "Authenticated can view notifications"
ON notifications FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Leaders can create notifications" ON notifications;
CREATE POLICY "Leaders can create notifications"
ON notifications FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "Users can view own reads" ON notification_reads;
CREATE POLICY "Users can view own reads"
ON notification_reads FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can mark own reads" ON notification_reads;
CREATE POLICY "Users can mark own reads"
ON notification_reads FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove own reads" ON notification_reads;
CREATE POLICY "Users can remove own reads"
ON notification_reads FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Leaders can view checkins" ON event_checkins;
CREATE POLICY "Leaders can view checkins"
ON event_checkins FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president', 'supervisor'))
);

DROP POLICY IF EXISTS "Leaders can record checkins" ON event_checkins;
CREATE POLICY "Leaders can record checkins"
ON event_checkins FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president', 'supervisor'))
  AND scanned_by = auth.uid()
);

CREATE OR REPLACE FUNCTION update_own_profile(
  p_full_name text,
  p_roll_number text,
  p_session text,
  p_department text,
  p_avatar_url text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_department NOT IN ('ee', 'bmet') THEN
    RAISE EXCEPTION 'Invalid department';
  END IF;
  UPDATE profiles
     SET full_name = NULLIF(p_full_name, ''),
         roll_number = NULLIF(p_roll_number, ''),
         session = NULLIF(p_session, ''),
         department = p_department::app_department,
         avatar_url = NULLIF(p_avatar_url, '')
   WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION update_own_profile(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION update_own_profile(text, text, text, text, text) TO authenticated;

GRANT SELECT ON notifications, event_checkins TO authenticated;
GRANT INSERT (kind, title, body, event_id, created_by) ON notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON notification_reads TO authenticated;
GRANT INSERT (event_id, user_id, scanned_by) ON event_checkins TO authenticated;
GRANT UPDATE (photo_url) ON leader_members TO authenticated;
GRANT UPDATE (banner_url, chief_guest_name, chief_guest_title, chief_guest_photo, status, event_date, event_time, venue, title, description) ON events TO authenticated;

-- avatars: any member manages their own folder; leaders keep gallery/posters
DROP POLICY IF EXISTS "Members can upload avatars" ON storage.objects;
CREATE POLICY "Members can upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);
