CREATE TABLE public.game_checkpoints (
  user_id uuid NOT NULL,
  game_key text NOT NULL,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_checkpoints TO authenticated;
GRANT ALL ON public.game_checkpoints TO service_role;
ALTER TABLE public.game_checkpoints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own checkpoints" ON public.game_checkpoints FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Players insert own checkpoints" ON public.game_checkpoints FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Players update own checkpoints" ON public.game_checkpoints FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Players delete own checkpoints" ON public.game_checkpoints FOR DELETE TO authenticated USING (user_id = auth.uid());