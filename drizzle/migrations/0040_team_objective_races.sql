CREATE TABLE public.team_races (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), team_id uuid NOT NULL REFERENCES public.class_teams(id) ON DELETE CASCADE,
 teacher_id uuid NOT NULL, title text NOT NULL CHECK(length(title) BETWEEN 1 AND 120), game_path text NOT NULL,
 objectives jsonb NOT NULL, status text NOT NULL DEFAULT 'lobby' CHECK(status IN ('lobby','active','finished')),
 started_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.team_races TO authenticated; GRANT ALL ON public.team_races TO service_role;
ALTER TABLE public.team_races ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.team_race_players (
 race_id uuid NOT NULL REFERENCES public.team_races(id) ON DELETE CASCADE, user_id uuid NOT NULL, display_name text NOT NULL,
 joined_at timestamptz, PRIMARY KEY(race_id,user_id)
);
GRANT SELECT ON public.team_race_players TO authenticated; GRANT ALL ON public.team_race_players TO service_role;
ALTER TABLE public.team_race_players ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.team_race_claims (
 race_id uuid NOT NULL, user_id uuid NOT NULL, objective integer NOT NULL CHECK(objective>=0), evidence text NOT NULL,
 submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(), approved boolean, reviewed_at timestamptz,
 PRIMARY KEY(race_id,user_id,objective), FOREIGN KEY(race_id,user_id) REFERENCES public.team_race_players(race_id,user_id) ON DELETE CASCADE
);
GRANT SELECT ON public.team_race_claims TO authenticated; GRANT ALL ON public.team_race_claims TO service_role;
ALTER TABLE public.team_race_claims ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.team_race_visible(_race uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND (EXISTS(SELECT 1 FROM public.team_races WHERE id=_race AND teacher_id=auth.uid()) OR EXISTS(SELECT 1 FROM public.team_race_players WHERE race_id=_race AND user_id=auth.uid()))
$$;
REVOKE ALL ON FUNCTION public.team_race_visible(uuid) FROM public,anon; GRANT EXECUTE ON FUNCTION public.team_race_visible(uuid) TO authenticated,service_role;
CREATE POLICY race_read ON public.team_races FOR SELECT TO authenticated USING(public.team_race_visible(id));
CREATE POLICY race_players_read ON public.team_race_players FOR SELECT TO authenticated USING(public.team_race_visible(race_id));
CREATE POLICY race_claims_read ON public.team_race_claims FOR SELECT TO authenticated USING(public.team_race_visible(race_id));
CREATE FUNCTION public.create_team_race(_team uuid,_title text,_path text,_objectives jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rid uuid; item jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) OR NOT EXISTS(SELECT 1 FROM public.class_teams t JOIN public.classes c ON c.id=t.class_id JOIN public.schools s ON s.id=c.school_id WHERE t.id=_team AND (s.owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'))) THEN RAISE EXCEPTION 'Apenas o responsável pela turma pode criar a disputa'; END IF;
 IF _title IS NULL OR length(trim(_title)) NOT BETWEEN 1 AND 120 OR _path IS NULL OR _path !~ '^/(minijogos(\?jogo=[a-z]+)?|aula/treino|laboratorio|olimpiadas|partidas-ao-vivo|sala-virtual|sala-equipes|\?tab=(battle|quiz))$' OR jsonb_typeof(_objectives) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Confira o jogo, título e objetivos'; END IF;
 IF jsonb_array_length(_objectives) NOT BETWEEN 1 AND 15 THEN RAISE EXCEPTION 'Inclua de 1 a 15 objetivos'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(_objectives) LOOP IF jsonb_typeof(item) IS DISTINCT FROM 'string' OR length(trim(item#>>'{}')) NOT BETWEEN 1 AND 300 THEN RAISE EXCEPTION 'Objetivo inválido'; END IF; END LOOP;
 INSERT INTO public.team_races(team_id,teacher_id,title,game_path,objectives) VALUES(_team,auth.uid(),trim(_title),_path,_objectives) RETURNING id INTO rid;
 INSERT INTO public.team_race_players(race_id,user_id,display_name) SELECT rid,m.user_id,coalesce(nullif(p.full_name,''),p.username,'Aluno') FROM public.class_team_members m JOIN public.class_teams t ON t.id=m.team_id JOIN public.class_members cm ON cm.class_id=t.class_id AND cm.user_id=m.user_id AND cm.status='approved' JOIN public.profiles p ON p.id=m.user_id WHERE m.team_id=_team;
 IF (SELECT count(*) FROM public.team_race_players WHERE race_id=rid)<2 THEN RAISE EXCEPTION 'A equipe precisa de pelo menos dois alunos aprovados'; END IF;
 RETURN rid;
END $$;
CREATE FUNCTION public.team_race_action(_race uuid,_action text,_objective integer DEFAULT NULL,_evidence text DEFAULT NULL,_player uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.team_races;
BEGIN
 SELECT * INTO r FROM public.team_races WHERE id=_race FOR UPDATE;
 IF r.id IS NULL OR NOT public.team_race_visible(_race) THEN RAISE EXCEPTION 'Sem acesso à disputa'; END IF;
 IF _action='join' THEN
 IF r.status<>'lobby' THEN RAISE EXCEPTION 'A disputa já começou'; END IF;
 UPDATE public.team_race_players SET joined_at=coalesce(joined_at,clock_timestamp()) WHERE race_id=_race AND user_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Você não faz parte da equipe'; END IF;
 ELSIF _action IN ('start','close','approve','reject') THEN
 IF r.teacher_id<>auth.uid() THEN RAISE EXCEPTION 'Apenas o professor responsável'; END IF;
 IF _action='start' THEN
 IF r.status<>'lobby' OR (SELECT count(*) FROM public.team_race_players WHERE race_id=_race AND joined_at IS NOT NULL)<2 THEN RAISE EXCEPTION 'Aguarde pelo menos dois alunos entrarem'; END IF;
 UPDATE public.team_races SET status='active',started_at=clock_timestamp() WHERE id=_race;
 ELSIF _action='close' THEN
 UPDATE public.team_races SET status='finished' WHERE id=_race;
 ELSE
 IF r.status<>'active' THEN RAISE EXCEPTION 'A disputa não está em andamento'; END IF;
 UPDATE public.team_race_claims SET approved=(_action='approve'),reviewed_at=clock_timestamp() WHERE race_id=_race AND user_id=_player AND objective=_objective AND approved IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pedido já revisado ou inexistente'; END IF;
 END IF;
 ELSIF _action='claim' THEN
 IF r.status<>'active' OR _objective IS NULL OR _objective<0 OR _objective>=jsonb_array_length(r.objectives) OR _evidence IS NULL OR length(trim(_evidence)) NOT BETWEEN 3 AND 2000 OR NOT EXISTS(SELECT 1 FROM public.team_race_players WHERE race_id=_race AND user_id=auth.uid() AND joined_at IS NOT NULL) THEN RAISE EXCEPTION 'Confira o objetivo e descreva seu resultado'; END IF;
 INSERT INTO public.team_race_claims(race_id,user_id,objective,evidence) VALUES(_race,auth.uid(),_objective,trim(_evidence)) ON CONFLICT(race_id,user_id,objective) DO UPDATE SET evidence=excluded.evidence,submitted_at=clock_timestamp(),approved=NULL,reviewed_at=NULL WHERE team_race_claims.approved=false;
 ELSE RAISE EXCEPTION 'Ação inválida'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.create_team_race(uuid,text,text,jsonb) FROM public,anon; GRANT EXECUTE ON FUNCTION public.create_team_race(uuid,text,text,jsonb) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.team_race_action(uuid,text,integer,text,uuid) FROM public,anon; GRANT EXECUTE ON FUNCTION public.team_race_action(uuid,text,integer,text,uuid) TO authenticated,service_role;
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_races, public.team_race_players, public.team_race_claims;