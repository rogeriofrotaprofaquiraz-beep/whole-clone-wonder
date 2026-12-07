CREATE TABLE public.adventure_round_rewards(
  run_id uuid NOT NULL REFERENCES public.adventure_runs(id) ON DELETE CASCADE,
  round integer NOT NULL CHECK (round BETWEEN 0 AND 9999),
  user_id uuid NOT NULL,
  correct boolean NOT NULL,
  coins integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, round)
);
CREATE INDEX adventure_round_rewards_user_idx ON public.adventure_round_rewards(user_id);
GRANT SELECT ON public.adventure_round_rewards TO authenticated;
GRANT ALL ON public.adventure_round_rewards TO service_role;
ALTER TABLE public.adventure_round_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_round_rewards ON public.adventure_round_rewards FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.answer_adventure_round(_run uuid, _round integer, _answer integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ok boolean; amount integer; inserted integer; era integer; cycle integer;
BEGIN
  IF auth.uid() IS NULL OR _round IS NULL OR _round NOT BETWEEN 0 AND 9999 OR _answer IS NULL OR _answer NOT BETWEEN 0 AND 3
     OR NOT EXISTS (SELECT 1 FROM public.adventure_runs WHERE id = _run AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Jornada ou resposta inválida';
  END IF;
  era := _round % 15;
  cycle := _round / 15;
  ok := (_answer = ((era + cycle) % 4));
  amount := CASE WHEN ok THEN 4 ELSE 1 END;
  INSERT INTO public.adventure_round_rewards(run_id, round, user_id, correct, coins)
    VALUES (_run, _round, auth.uid(), ok, amount) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  IF inserted = 1 THEN
    INSERT INTO public.player_wallet(user_id, coins, lifetime_coins) VALUES (auth.uid(), amount, amount)
    ON CONFLICT (user_id) DO UPDATE SET coins = player_wallet.coins + amount, lifetime_coins = player_wallet.lifetime_coins + amount;
  END IF;
  RETURN jsonb_build_object('correct', ok, 'credited', CASE WHEN inserted = 1 THEN amount ELSE 0 END,
    'coins', (SELECT coins FROM public.player_wallet WHERE user_id = auth.uid()));
END $$;
REVOKE ALL ON FUNCTION public.answer_adventure_round(uuid, integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.answer_adventure_round(uuid, integer, integer) TO authenticated, service_role;
COMMENT ON FUNCTION public.answer_adventure_era(uuid, integer, integer) IS 'DEPRECATED: replaced by answer_adventure_round';