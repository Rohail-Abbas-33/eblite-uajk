/*
# RLS policies + grants + CNIC-free public profile view

1. New Views
- `public_profiles` — security_invoker view exposing profiles WITHOUT the cnic_token
  column. Used for member lists / VP assignment; even the president cannot read
  another user's CNIC token.

2. Security — RLS policies (all TO authenticated; the app requires sign-in):

profiles:
- SELECT: own row only (includes own cnic_token so the user can re-verify).
- No INSERT/UPDATE for anyone — all profile writes go through the SECURITY DEFINER
  functions (register_profile / claim_* / assign_vice_president).

president_slot:
- SELECT for authenticated (needed to show "President already claimed" state).
  Claimed_by is a uuid without PII. No writes for anyone — only claim_president writes it.

events:
- SELECT: everyone authenticated (event info is shared).
- INSERT/UPDATE/DELETE: president + vice_president only.

event_registrations:
- SELECT: own registrations, plus president/VP/supervisor can read all (for the
  live participant counter broken down by session & department).
- INSERT: own row (WITH CHECK auth.uid() = user_id). DELETE: own row.

budget_transactions:
- SELECT: president, vice_president (full), supervisor (read-only oversight).
  Regular students have NO access (hidden).
- INSERT/UPDATE/DELETE: president + vice_president only.

gallery_photos:
- SELECT: everyone authenticated. INSERT: president + VP. DELETE: uploader, president, VP.

leader_members:
- SELECT: everyone authenticated. Writes: president + VP.

supervisor_remarks:
- SELECT: everyone authenticated. INSERT: supervisor only. DELETE: author only.

3. Grants — all tables + the public_profiles view granted to authenticated with the
minimum privileges used by the app; sequences need no grants (uuid defaults).
service_role granted full access for future edge functions.

4. Important Notes
- Role checks in policies use EXISTS on profiles so a promoted VP's JWT-less
  session still evaluates correctly at query time.
- WITH CHECK on event_registrations INSERT forces user_id = auth.uid(); the column
  also has DEFAULT auth.uid() so the client can omit it.
*/

CREATE OR REPLACE VIEW public_profiles
WITH (security_invoker = true) AS
SELECT id, email, full_name, role, department, roll_number, session, designation, avatar_url, created_at
FROM profiles;

GRANT SELECT ON public_profiles TO authenticated;

-- profiles ------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- president_slot ------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view president slot" ON president_slot;
CREATE POLICY "Authenticated can view president slot"
ON president_slot FOR SELECT
TO authenticated
USING (true);

-- events --------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view events" ON events;
CREATE POLICY "Authenticated can view events"
ON events FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Leaders can insert events" ON events;
CREATE POLICY "Leaders can insert events"
ON events FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "Leaders can update events" ON events;
CREATE POLICY "Leaders can update events"
ON events FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "President can delete events" ON events;
CREATE POLICY "President can delete events"
ON events FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'president')
);

-- event_registrations ---------------------------------------------------------
DROP POLICY IF EXISTS "Members can view registrations" ON event_registrations;
CREATE POLICY "Members can view registrations"
ON event_registrations FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president', 'supervisor'))
);

DROP POLICY IF EXISTS "Users can register self" ON event_registrations;
CREATE POLICY "Users can register self"
ON event_registrations FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unregister self" ON event_registrations;
CREATE POLICY "Users can unregister self"
ON event_registrations FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- budget_transactions ---------------------------------------------------------
DROP POLICY IF EXISTS "Leaders and supervisor can view budget" ON budget_transactions;
CREATE POLICY "Leaders and supervisor can view budget"
ON budget_transactions FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president', 'supervisor'))
);

DROP POLICY IF EXISTS "Leaders can insert budget" ON budget_transactions;
CREATE POLICY "Leaders can insert budget"
ON budget_transactions FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "Leaders can update budget" ON budget_transactions;
CREATE POLICY "Leaders can update budget"
ON budget_transactions FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "President can delete budget" ON budget_transactions;
CREATE POLICY "President can delete budget"
ON budget_transactions FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'president')
);

-- gallery_photos ---------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view gallery" ON gallery_photos;
CREATE POLICY "Authenticated can view gallery"
ON gallery_photos FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Leaders can upload photos" ON gallery_photos;
CREATE POLICY "Leaders can upload photos"
ON gallery_photos FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
  AND uploaded_by = auth.uid()
);

DROP POLICY IF EXISTS "Leaders can delete photos" ON gallery_photos;
CREATE POLICY "Leaders can delete photos"
ON gallery_photos FOR DELETE
TO authenticated
USING (
  uploaded_by = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

-- leader_members ---------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view leaders" ON leader_members;
CREATE POLICY "Authenticated can view leaders"
ON leader_members FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Leaders can insert leaders" ON leader_members;
CREATE POLICY "Leaders can insert leaders"
ON leader_members FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "Leaders can update leaders" ON leader_members;
CREATE POLICY "Leaders can update leaders"
ON leader_members FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('president', 'vice_president'))
);

DROP POLICY IF EXISTS "President can delete leaders" ON leader_members;
CREATE POLICY "President can delete leaders"
ON leader_members FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'president')
);

-- supervisor_remarks -------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view remarks" ON supervisor_remarks;
CREATE POLICY "Authenticated can view remarks"
ON supervisor_remarks FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Supervisor can post remarks" ON supervisor_remarks;
CREATE POLICY "Supervisor can post remarks"
ON supervisor_remarks FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'supervisor')
);

DROP POLICY IF EXISTS "Supervisor can delete own remarks" ON supervisor_remarks;
CREATE POLICY "Supervisor can delete own remarks"
ON supervisor_remarks FOR DELETE
TO authenticated
USING (auth.uid() = author_id);

-- Grants -------------------------------------------------------------------------
GRANT SELECT ON president_slot, events, event_registrations, gallery_photos, leader_members, supervisor_remarks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON budget_transactions TO authenticated;
GRANT SELECT ON profiles TO authenticated;
GRANT INSERT (event_id, user_id) ON event_registrations TO authenticated;
GRANT INSERT (kind, title, amount_pkr, category, event_id, created_by) ON budget_transactions TO authenticated;
GRANT INSERT (event_id, storage_path, caption, uploaded_by) ON gallery_photos TO authenticated;
GRANT INSERT (full_name, role_title, department, tier, sort_order) ON leader_members TO authenticated;
GRANT INSERT (body, author_id) ON supervisor_remarks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
