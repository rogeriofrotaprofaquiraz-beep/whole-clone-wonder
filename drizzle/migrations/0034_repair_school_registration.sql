CREATE OR REPLACE FUNCTION public.school_class_visible(_class uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS (SELECT 1 FROM public.classes c JOIN public.schools s ON s.id=c.school_id WHERE c.id=_class AND (public.is_staff(auth.uid()) OR s.owner_id=auth.uid() OR EXISTS(SELECT 1 FROM public.class_members m WHERE m.class_id=c.id AND m.user_id=auth.uid()))) $$;
REVOKE ALL ON FUNCTION public.school_class_visible(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.school_class_visible(uuid) TO authenticated;
ALTER POLICY "classes visible to staff, owner, members" ON public.classes USING (public.school_class_visible(id));
CREATE OR REPLACE FUNCTION public.submit_school_registration(_name text,_birth date,_guardian text,_class uuid DEFAULT NULL,_code text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE cid uuid; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para enviar o cadastro' USING ERRCODE='42501'; END IF;
IF nullif(trim(_name),'') IS NULL OR _birth IS NULL OR _birth>current_date OR _guardian !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'Confira nome, nascimento e e-mail do responsável'; END IF;
IF nullif(trim(_code),'') IS NOT NULL THEN SELECT id INTO cid FROM public.classes WHERE invite_code=upper(trim(_code)); IF cid IS NULL THEN RAISE EXCEPTION 'Código de convite inválido'; END IF; ELSE cid:=_class; END IF;
IF cid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.classes WHERE id=cid) THEN RAISE EXCEPTION 'Turma não encontrada'; END IF;
INSERT INTO public.profiles(id,full_name,birth_date,guardian_email,registration_completed) VALUES(auth.uid(),trim(_name),_birth,trim(_guardian),true) ON CONFLICT(id) DO UPDATE SET full_name=excluded.full_name,birth_date=excluded.birth_date,guardian_email=excluded.guardian_email,registration_completed=true;
IF cid IS NOT NULL THEN INSERT INTO public.class_members(class_id,user_id,role,status) VALUES(cid,auth.uid(),'student','pending') ON CONFLICT(class_id,user_id) DO NOTHING; END IF;
END $$;
REVOKE ALL ON FUNCTION public.submit_school_registration(text,date,text,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_school_registration(text,date,text,uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.add_school_students(_class uuid,_emails text[]) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE added integer; BEGIN
IF NOT EXISTS(SELECT 1 FROM public.classes c JOIN public.schools s ON s.id=c.school_id WHERE c.id=_class AND (s.owner_id=auth.uid() OR public.has_role(auth.uid(),'admin'))) THEN RAISE EXCEPTION 'Sem permissão para cadastrar alunos nesta turma' USING ERRCODE='42501'; END IF;
INSERT INTO public.class_members(class_id,user_id,role,status) SELECT _class,p.id,'student','approved' FROM public.profiles p WHERE lower(p.email)=ANY(SELECT lower(trim(e)) FROM unnest(_emails) e) ON CONFLICT(class_id,user_id) DO NOTHING;
GET DIAGNOSTICS added=ROW_COUNT; RETURN added;
END $$;
REVOKE ALL ON FUNCTION public.add_school_students(uuid,text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_school_students(uuid,text[]) TO authenticated;