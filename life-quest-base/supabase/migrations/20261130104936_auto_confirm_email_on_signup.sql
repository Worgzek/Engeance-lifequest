-- Demo / student setup without SMTP: confirm email on signup so the app
-- can sign in immediately. Prefer Auth → Providers → Email →
-- "Confirm email" OFF in the dashboard if you do not want this trigger.
-- Production apps should enable real email confirmation + SMTP instead.

CREATE OR REPLACE FUNCTION public.auto_confirm_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, now());
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.auto_confirm_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS auto_confirm_user_trigger ON auth.users;
CREATE TRIGGER auto_confirm_user_trigger
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_confirm_user();
