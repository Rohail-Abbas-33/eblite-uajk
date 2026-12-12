/*
# Public check for whether the President slot is claimed

1. New Functions
- `is_president_claimed() RETURNS boolean` — SECURITY DEFINER. Returns whether the
  single President slot has been claimed, WITHOUT exposing claimed_by (a user uuid)
  to unauthenticated callers. Used by the entry screen to disable the gold tile.

2. Security
- EXECUTE granted to anon + authenticated (this is the only call the app makes
  before sign-in). Revoked from PUBLIC. No table grants to anon are added —
  anon keeps zero direct table access.

3. Important Notes
- Frontend must call supabase.rpc('is_president_claimed') instead of selecting
  from president_slot when signed out.
*/

CREATE OR REPLACE FUNCTION is_president_claimed()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT claimed_by IS NOT NULL FROM president_slot WHERE id = 1;
$$;

REVOKE EXECUTE ON FUNCTION is_president_claimed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_president_claimed() TO anon, authenticated;
