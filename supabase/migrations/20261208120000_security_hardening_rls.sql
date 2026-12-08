-- Security hardening: remove free authenticated inserts for premium content;
-- force new signups to student role only.

-- ---------------------------------------------------------------------------
-- Drop permissive INSERT policies from 20261204050000_production_live_hardening
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users insert own achievements" ON public.achievements;
DROP POLICY IF EXISTS "Users insert own job postings" ON public.job_postings;
DROP POLICY IF EXISTS "Users insert own public events" ON public.public_events;
DROP POLICY IF EXISTS "Employers insert own ads" ON public.employer_ads;

REVOKE INSERT ON public.achievements FROM authenticated;
REVOKE INSERT ON public.job_postings FROM authenticated;
REVOKE INSERT ON public.public_events FROM authenticated;
REVOKE INSERT ON public.employer_ads FROM authenticated;

-- ---------------------------------------------------------------------------
-- Signup: always assign student role (ignore metadata role escalation)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, role, points, rank)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'user'), '@', 1)),
    'student'::public.user_role,
    0,
    'bronze'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();