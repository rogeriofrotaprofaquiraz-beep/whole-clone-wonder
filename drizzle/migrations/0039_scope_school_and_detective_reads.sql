CREATE OR REPLACE FUNCTION public.school_visible(_school uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.schools s
    WHERE s.id = _school AND (
      s.owner_id = auth.uid()
      OR public.is_staff(auth.uid())
      OR EXISTS (SELECT 1 FROM public.classes c JOIN public.class_members m ON m.class_id = c.id
                 WHERE c.school_id = s.id AND m.user_id = auth.uid())
    )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.school_visible(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.school_visible(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.registration_schools()
RETURNS TABLE(id uuid, name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.name FROM public.schools s WHERE auth.uid() IS NOT NULL ORDER BY s.name
$$;
REVOKE EXECUTE ON FUNCTION public.registration_schools() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.registration_schools() TO authenticated, service_role;

DROP POLICY IF EXISTS "signed-in users read schools" ON public.schools;
CREATE POLICY "schools visible to staff, owner, members" ON public.schools
  FOR SELECT TO authenticated USING (public.school_visible(id));

CREATE OR REPLACE FUNCTION public.detective_case_visible(_author uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() = _author
    OR public.is_staff(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.class_members me
      JOIN public.classes c ON c.id = me.class_id
      JOIN public.schools s ON s.id = c.school_id
      WHERE me.user_id = auth.uid() AND me.status = 'approved'
        AND (s.owner_id = _author
             OR EXISTS (SELECT 1 FROM public.class_members t WHERE t.class_id = c.id AND t.user_id = _author))
    )
$$;
REVOKE EXECUTE ON FUNCTION public.detective_case_visible(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.detective_case_visible(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS detective_read ON public.detective_cases;
CREATE POLICY detective_read ON public.detective_cases
  FOR SELECT TO authenticated USING (public.detective_case_visible(created_by));