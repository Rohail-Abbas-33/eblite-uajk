/*
# CNIC token helper + atomic President claim + VP assignment functions (retry: explicit digest extension schema)

1. New Functions
- `cnic_token(raw text) RETURNS text` — SECURITY DEFINER. Normalizes a CNIC
  (strips dashes/spaces) and returns a deterministic HMAC-SHA-256 token used for
  exact-match CNIC verification. Raw CNICs are never stored. Uses extensions.digest
  / extensions.hmac (pgcrypto is installed in the extensions schema on Supabase).
- `register_profile` — SECURITY DEFINER: creates the caller's student profile
  (role locked to 'student') so a user can never self-assign a privileged role.
- `claim_president(p_full_name, p_department, p_cnic, p_code) RETURNS json` —
  SECURITY DEFINER, atomic President claim: validates EBLITE-PRES-2026, checks the
  singleton slot is unclaimed, writes the profile, marks the slot claimed. Once
  claimed, nobody else can ever claim it.
- `claim_supervisor(p_full_name, p_department, p_designation, p_cnic, p_code)` —
  validates EBLITE-SUP-2026 and creates the caller's supervisor profile.
- `verify_cnic(p_cnic text) RETURNS boolean` — checks the caller's stored CNIC
  token for the mandatory sign-in CNIC gate, without exposing the CNIC.
- `assign_vice_president(p_user_id uuid, p_cnic text)` — only a President whose
  CNIC matches the stored token can assign the VP role to a registered student.

2. Security
- EXECUTE revoked from PUBLIC/anon on all functions, granted to `authenticated`
  (service_role for the internal helper). All are SECURITY DEFINER with a locked
  search_path. Secret codes are compared only inside the database.

3. Important Notes
- Raw CNICs are never stored anywhere; only the HMAC token.
- Regular sign-up cannot write the profiles table directly — it must call
  register_profile, which locks role to 'student'.
*/

CREATE OR REPLACE FUNCTION cnic_token(raw text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT encode(
    extensions.hmac(convert_to(regexp_replace(raw, '[^0-9]', '', 'g'), 'UTF8'),
         'eblite-cnic-pepper-2026'::bytea, 'sha256'),
    'hex')
$$;

CREATE OR REPLACE FUNCTION register_profile(
  p_full_name text,
  p_department text,
  p_roll_number text,
  p_session text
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
  INSERT INTO profiles (id, email, full_name, role, department, roll_number, session)
  VALUES (auth.uid(),
          (SELECT email FROM auth.users WHERE id = auth.uid()),
          p_full_name,
          'student',
          p_department::app_department,
          NULLIF(p_roll_number, ''),
          NULLIF(p_session, ''))
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        department = EXCLUDED.department,
        roll_number = EXCLUDED.roll_number,
        session = EXCLUDED.session;
END;
$$;

CREATE OR REPLACE FUNCTION claim_president(
  p_full_name text,
  p_department text,
  p_cnic text,
  p_code text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_code <> 'EBLITE-PRES-2026' THEN
    RAISE EXCEPTION 'Invalid secret code';
  END IF;
  IF regexp_replace(p_cnic, '[^0-9]', '', 'g') !~ '^\d{13}$' THEN
    RAISE EXCEPTION 'CNIC must be in XXXXX-XXXXXXX-X format';
  END IF;
  UPDATE president_slot
     SET claimed_by = v_uid, claimed_at = now()
   WHERE id = 1 AND claimed_by IS NULL
   RETURNING claimed_by INTO v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The President position has already been claimed';
  END IF;
  SELECT email INTO v_email FROM auth.users WHERE id = auth.uid();
  INSERT INTO profiles (id, email, full_name, role, department, cnic_token)
  VALUES (auth.uid(), v_email, p_full_name, 'president', p_department::app_department, cnic_token(p_cnic))
  ON CONFLICT (id) DO UPDATE
    SET role = 'president', cnic_token = cnic_token(p_cnic);
  RETURN json_build_object('ok', true, 'role', 'president');
END;
$$;

CREATE OR REPLACE FUNCTION claim_supervisor(
  p_full_name text,
  p_department text,
  p_designation text,
  p_cnic text,
  p_code text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_code <> 'EBLITE-SUP-2026' THEN
    RAISE EXCEPTION 'Invalid secret code';
  END IF;
  IF regexp_replace(p_cnic, '[^0-9]', '', 'g') !~ '^\d{13}$' THEN
    RAISE EXCEPTION 'CNIC must be in XXXXX-XXXXXXX-X format';
  END IF;
  SELECT email INTO v_email FROM auth.users WHERE id = auth.uid();
  INSERT INTO profiles (id, email, full_name, role, department, designation, cnic_token)
  VALUES (auth.uid(), v_email, p_full_name, 'supervisor', p_department::app_department, p_designation, cnic_token(p_cnic))
  ON CONFLICT (id) DO UPDATE
    SET role = 'supervisor', designation = p_designation, cnic_token = cnic_token(p_cnic);
  RETURN json_build_object('ok', true, 'role', 'supervisor');
END;
$$;

CREATE OR REPLACE FUNCTION verify_cnic(p_cnic text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND cnic_token = cnic_token(p_cnic)
  );
$$;

CREATE OR REPLACE FUNCTION assign_vice_president(p_user_id uuid, p_cnic text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller record;
BEGIN
  SELECT * INTO v_caller FROM profiles WHERE id = auth.uid();
  IF NOT FOUND OR v_caller.role <> 'president' THEN
    RAISE EXCEPTION 'Only the President can assign a Vice President';
  END IF;
  IF v_caller.cnic_token IS NULL OR v_caller.cnic_token <> cnic_token(p_cnic) THEN
    RAISE EXCEPTION 'CNIC verification failed';
  END IF;
  UPDATE profiles SET role = 'vice_president' WHERE id = p_user_id AND role = 'student';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found or not eligible';
  END IF;
  RETURN json_build_object('ok', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION cnic_token(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION register_profile(text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION claim_president(text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION claim_supervisor(text, text, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION verify_cnic(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION assign_vice_president(uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION cnic_token(text) TO service_role;
GRANT EXECUTE ON FUNCTION register_profile(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION claim_president(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION claim_supervisor(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION verify_cnic(text) TO authenticated;
GRANT EXECUTE ON FUNCTION assign_vice_president(uuid, text) TO authenticated;
