CREATE TABLE IF NOT EXISTS public.checklist_contents (
  target_id text NOT NULL,
  item_key text NOT NULL,
  content text DEFAULT ''::text,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_id, item_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_contents TO authenticated;
GRANT ALL ON public.checklist_contents TO service_role;
ALTER TABLE public.checklist_contents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read checklist_contents" ON public.checklist_contents FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin checklist_contents" ON public.checklist_contents FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
