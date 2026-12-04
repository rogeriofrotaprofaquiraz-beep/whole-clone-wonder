CREATE TABLE public.adventure_runs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.adventure_runs TO authenticated; GRANT ALL ON public.adventure_runs TO service_role; ALTER TABLE public.adventure_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_runs ON public.adventure_runs FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.adventure_era_rewards(run_id uuid NOT NULL REFERENCES public.adventure_runs(id) ON DELETE CASCADE,era integer NOT NULL CHECK(era BETWEEN 0 AND 14),user_id uuid NOT NULL,correct boolean NOT NULL,coins integer NOT NULL,PRIMARY KEY(run_id,era));
GRANT SELECT ON public.adventure_era_rewards TO authenticated; GRANT ALL ON public.adventure_era_rewards TO service_role; ALTER TABLE public.adventure_era_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_rewards ON public.adventure_era_rewards FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.start_adventure_run() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE rid uuid; BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta'; END IF; INSERT INTO public.adventure_runs(user_id) VALUES(auth.uid()) RETURNING id INTO rid; RETURN rid; END $$;
CREATE FUNCTION public.answer_adventure_era(_run uuid,_era integer,_answer integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE ok boolean; amount integer; inserted integer; BEGIN
 IF auth.uid() IS NULL OR _era IS NULL OR _era NOT BETWEEN 0 AND 14 OR _answer IS NULL OR _answer NOT BETWEEN 0 AND 3 OR NOT EXISTS(SELECT 1 FROM public.adventure_runs WHERE id=_run AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Jornada ou resposta inválida'; END IF;
 ok:=(_answer=(_era%4)); amount:=CASE WHEN ok THEN 4 ELSE 1 END;
 INSERT INTO public.adventure_era_rewards(run_id,era,user_id,correct,coins) VALUES(_run,_era,auth.uid(),ok,amount) ON CONFLICT DO NOTHING; GET DIAGNOSTICS inserted=ROW_COUNT;
 IF inserted=1 THEN INSERT INTO public.player_wallet(user_id,coins,lifetime_coins) VALUES(auth.uid(),amount,amount) ON CONFLICT(user_id) DO UPDATE SET coins=player_wallet.coins+amount,lifetime_coins=player_wallet.lifetime_coins+amount;
 END IF;
 RETURN jsonb_build_object('correct',ok,'credited',CASE WHEN inserted=1 THEN amount ELSE 0 END,'coins',(SELECT coins FROM public.player_wallet WHERE user_id=auth.uid()));
 END $$;
CREATE FUNCTION public.adventure_equip_item(_item text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
 DECLARE price integer; slot text; a public.player_avatars; admin boolean; balance integer; BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta'; END IF;
 SELECT v.cost,v.slot INTO price,slot FROM (VALUES ('outfit_casual',0,'outfit'),('outfit_cientista',40,'outfit'),('outfit_heroi',80,'outfit'),('outfit_futurista',100,'outfit'),('outfit_formal',50,'outfit'),('acc_oculos',40,'accessory'),('acc_mochila',70,'accessory'),('acc_luvas',30,'accessory')) AS v(item,cost,slot) WHERE item=_item;
 IF price IS NULL THEN RAISE EXCEPTION 'Item indisponível'; END IF;
 admin:=public.has_role(auth.uid(),'admin');
 INSERT INTO public.player_wallet(user_id,coins,lifetime_coins) VALUES(auth.uid(),0,0) ON CONFLICT DO NOTHING;
 SELECT coins INTO balance FROM public.player_wallet WHERE user_id=auth.uid() FOR UPDATE;
 INSERT INTO public.player_avatars(user_id) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
 SELECT * INTO a FROM public.player_avatars WHERE user_id=auth.uid() FOR UPDATE;
 IF NOT (_item=ANY(coalesce(a.unlocked,ARRAY[]::text[]))) THEN
 IF NOT admin AND balance<price THEN RAISE EXCEPTION 'Átomos insuficientes'; END IF;
 IF NOT admin THEN UPDATE public.player_wallet SET coins=coins-price WHERE user_id=auth.uid(); balance:=balance-price; END IF;
 UPDATE public.player_avatars SET unlocked=array_append(coalesce(unlocked,ARRAY[]::text[]),_item) WHERE user_id=auth.uid();
 END IF;
 UPDATE public.player_avatars SET equipped=coalesce(equipped,'{}'::jsonb)||jsonb_build_object(slot,_item) WHERE user_id=auth.uid();
 RETURN jsonb_build_object('coins',balance,'admin',admin);
 END $$;
REVOKE ALL ON FUNCTION public.start_adventure_run() FROM public,anon; GRANT EXECUTE ON FUNCTION public.start_adventure_run() TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.answer_adventure_era(uuid,integer,integer) FROM public,anon; GRANT EXECUTE ON FUNCTION public.answer_adventure_era(uuid,integer,integer) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.adventure_equip_item(text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.adventure_equip_item(text) TO authenticated,service_role;