-- Wallet credits system + security-hardened RLS for premium content
-- 1 credit = 1 KES. Users top up via M-Pesa STK push.

-- ---------------------------------------------------------------------------
-- Wallets
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  balance_credits integer NOT NULL DEFAULT 0 CHECK (balance_credits >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('topup', 'spend', 'refund', 'bonus')),
  amount integer NOT NULL CHECK (amount > 0),
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  action_key text,
  reference_id text,
  mpesa_receipt text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user_id ON public.wallet_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_created_at ON public.wallet_transactions(created_at DESC);

-- ---------------------------------------------------------------------------
-- M-Pesa payment intents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_kes integer NOT NULL CHECK (amount_kes >= 10 AND amount_kes <= 150000),
  phone_number text NOT NULL,
  checkout_request_id text UNIQUE,
  merchant_request_id text,
  mpesa_receipt text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled', 'timeout')),
  result_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_payment_intents_user_id ON public.payment_intents(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_checkout ON public.payment_intents(checkout_request_id);

-- ---------------------------------------------------------------------------
-- Premium action costs (admin-configurable)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.premium_action_costs (
  action_key text PRIMARY KEY,
  label text NOT NULL,
  credit_cost integer NOT NULL CHECK (credit_cost >= 0),
  description text,
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.premium_action_costs (action_key, label, credit_cost, description) VALUES
  ('post_wall',       'Post on University Wall (Sifa)', 10,  'Share an achievement on the campus wall'),
  ('post_job',        'Post a Job (Ajira)',             50,  'Publish a job listing for students'),
  ('post_event',      'Post a Campus Event',            30,  'Create a public campus event'),
  ('post_employer_ad','Employer Job Listing',          100,  'Publish a paid employer recruitment ad'),
  ('ai_insights',     'AI Career Insights',             15,  'Generate personalised AI career insights'),
  ('ai_talent_search','AI Talent Search',              25,  'AI-powered candidate matching for employers'),
  ('ai_collab_match', 'AI Collaboration Match',         10,  'Find collaboration partners via AI')
ON CONFLICT (action_key) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Wallet RPCs (security definer — only trusted callers)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_wallet(p_user_id uuid)
RETURNS public.wallets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.wallets;
BEGIN
  SELECT * INTO v_wallet FROM public.wallets WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    INSERT INTO public.wallets (user_id, balance_credits)
    VALUES (p_user_id, 20)
    RETURNING * INTO v_wallet;

    INSERT INTO public.wallet_transactions (user_id, type, amount, balance_after, action_key, status, metadata)
    VALUES (p_user_id, 'bonus', 20, 20, 'welcome_bonus', 'completed', '{"reason":"new_user_bonus"}'::jsonb);
  END IF;
  RETURN v_wallet;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_wallet_balance(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance integer;
BEGIN
  SELECT balance_credits INTO v_balance
  FROM public.ensure_wallet(p_user_id);
  RETURN COALESCE(v_balance, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.spend_wallet_credits(
  p_user_id uuid,
  p_action_key text,
  p_reference_id text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cost integer;
  v_wallet public.wallets;
  v_new_balance integer;
  v_tx_id uuid;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_user');
  END IF;

  SELECT credit_cost INTO v_cost
  FROM public.premium_action_costs
  WHERE action_key = p_action_key AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'unknown_action');
  END IF;

  IF v_cost = 0 THEN
    RETURN jsonb_build_object('success', true, 'cost', 0, 'balance', public.get_wallet_balance(p_user_id));
  END IF;

  SELECT * INTO v_wallet FROM public.ensure_wallet(p_user_id) FOR UPDATE;

  IF v_wallet.balance_credits < v_cost THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'insufficient_credits',
      'required', v_cost,
      'balance', v_wallet.balance_credits
    );
  END IF;

  v_new_balance := v_wallet.balance_credits - v_cost;

  UPDATE public.wallets
  SET balance_credits = v_new_balance, updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.wallet_transactions (user_id, type, amount, balance_after, action_key, reference_id, status, metadata)
  VALUES (p_user_id, 'spend', v_cost, v_new_balance, p_action_key, p_reference_id, 'completed', p_metadata)
  RETURNING id INTO v_tx_id;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_tx_id,
    'cost', v_cost,
    'balance', v_new_balance
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.credit_wallet(
  p_user_id uuid,
  p_amount integer,
  p_type text,
  p_reference_id text DEFAULT NULL,
  p_mpesa_receipt text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.wallets;
  v_new_balance integer;
  v_tx_id uuid;
BEGIN
  IF p_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_amount');
  END IF;

  SELECT * INTO v_wallet FROM public.ensure_wallet(p_user_id) FOR UPDATE;
  v_new_balance := v_wallet.balance_credits + p_amount;

  UPDATE public.wallets
  SET balance_credits = v_new_balance, updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.wallet_transactions (user_id, type, amount, balance_after, reference_id, mpesa_receipt, status, metadata)
  VALUES (p_user_id, p_type, p_amount, v_new_balance, p_reference_id, p_mpesa_receipt, 'completed', p_metadata)
  RETURNING id INTO v_tx_id;

  RETURN jsonb_build_object('success', true, 'transaction_id', v_tx_id, 'balance', v_new_balance);
END;
$$;

-- Auto-create wallet when profile is created
CREATE OR REPLACE FUNCTION public.handle_new_profile_wallet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.ensure_wallet(NEW.user_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_created_wallet ON public.profiles;
CREATE TRIGGER on_profile_created_wallet
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile_wallet();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_action_costs ENABLE ROW LEVEL SECURITY;

-- Wallets: users read own balance only; no direct writes
DROP POLICY IF EXISTS "Users read own wallet" ON public.wallets;
CREATE POLICY "Users read own wallet"
  ON public.wallets FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Transactions: users read own history only
DROP POLICY IF EXISTS "Users read own transactions" ON public.wallet_transactions;
CREATE POLICY "Users read own transactions"
  ON public.wallet_transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Payment intents: users read own intents only
DROP POLICY IF EXISTS "Users read own payment intents" ON public.payment_intents;
CREATE POLICY "Users read own payment intents"
  ON public.payment_intents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Premium costs: everyone can read active costs
DROP POLICY IF EXISTS "Anyone reads premium costs" ON public.premium_action_costs;
CREATE POLICY "Anyone reads premium costs"
  ON public.premium_action_costs FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Achievements: users can only insert their own posts (credit gate enforced server-side)
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read achievements" ON public.achievements;
CREATE POLICY "Users read achievements"
  ON public.achievements FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users insert own achievements" ON public.achievements;
CREATE POLICY "Users insert own achievements"
  ON public.achievements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own achievements" ON public.achievements;
CREATE POLICY "Users update own achievements"
  ON public.achievements FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own achievements" ON public.achievements;
CREATE POLICY "Users delete own achievements"
  ON public.achievements FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Job postings RLS
ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads job postings" ON public.job_postings;
CREATE POLICY "Anyone reads job postings"
  ON public.job_postings FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users insert own job postings" ON public.job_postings;
CREATE POLICY "Users insert own job postings"
  ON public.job_postings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Public events RLS
ALTER TABLE public.public_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads public events" ON public.public_events;
CREATE POLICY "Anyone reads public events"
  ON public.public_events FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users insert own public events" ON public.public_events;
CREATE POLICY "Users insert own public events"
  ON public.public_events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Employer ads: employers manage own ads
DROP POLICY IF EXISTS "Employers read own ads" ON public.employer_ads;
CREATE POLICY "Employers read own ads"
  ON public.employer_ads FOR SELECT
  TO authenticated
  USING (employer_email = (SELECT email FROM auth.users WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Employers insert own ads" ON public.employer_ads;
CREATE POLICY "Employers insert own ads"
  ON public.employer_ads FOR INSERT
  TO authenticated
  WITH CHECK (employer_email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Grant execute on wallet RPCs to authenticated (called via edge functions with service role)
REVOKE ALL ON FUNCTION public.spend_wallet_credits FROM PUBLIC;
REVOKE ALL ON FUNCTION public.credit_wallet FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_wallet FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_wallet_balance(uuid) TO authenticated;
GRANT SELECT ON public.premium_action_costs TO authenticated;
