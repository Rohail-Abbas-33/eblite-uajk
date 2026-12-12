/*
# Self-service account deletion + president slot unlock + wing slot unassign grants

1. New Functions
- `delete_own_account() RETURNS void` — SECURITY DEFINER. Lets any signed-in member
  permanently delete their own account. Cleanup performed inside one call:
  * Frees the President singleton slot if the caller was the President (so the gold
    claim tile unlocks and leadership is not orphaned).
  * Nulls reference columns the user authored (event creator, budget entries,
    gallery photos, supervisor remarks, notification author, check-in scanner) so
    society history is preserved without blocking deletion.
  * Deletes the user's registrations, notification read markers, check-ins and
    profile; finally removes the auth user, which cascades the rest.
  * The client signs the user out immediately afterwards.

2. Security
- EXECUTE revoked from PUBLIC/anon, granted to `authenticated`. The function only
  ever acts on auth.uid() — one user cannot delete another account.
- President/VP already hold the leader_members UPDATE policy; column grants are
  widened so a wing slot can be reset to "Slot Open" (full_name, role_title,
  photo_url, sort_order).

3. Important Notes
- Deleting the auth user also revokes the session; the app signs out right after.
- Wing unassign is client-side (update the row back to placeholder) using existing
  RLS; no new function needed.
*/

CREATE OR REPLACE FUNCTION delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE president_slot SET claimed_by = NULL, claimed_at = NULL WHERE claimed_by = v_uid;
  UPDATE events SET created_by = NULL WHERE created_by = v_uid;
  UPDATE budget_transactions SET created_by = NULL WHERE created_by = v_uid;
  UPDATE gallery_photos SET uploaded_by = NULL WHERE uploaded_by = v_uid;
  UPDATE supervisor_remarks SET author_id = NULL WHERE author_id = v_uid;
  UPDATE notifications SET created_by = NULL WHERE created_by = v_uid;
  UPDATE event_checkins SET scanned_by = NULL WHERE scanned_by = v_uid;

  DELETE FROM event_registrations WHERE user_id = v_uid;
  DELETE FROM notification_reads WHERE user_id = v_uid;
  DELETE FROM event_checkins WHERE user_id = v_uid;

  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;

REVOKE EXECUTE ON FUNCTION delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION delete_own_account() TO authenticated;

GRANT UPDATE (full_name, role_title, photo_url, sort_order) ON leader_members TO authenticated;
