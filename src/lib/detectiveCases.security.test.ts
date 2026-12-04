import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
const sql = readFileSync("drizzle/migrations/0037_teacher_detective_cases.sql", "utf8");
const scoped = readFileSync("drizzle/migrations/0039_scope_school_and_detective_reads.sql", "utf8");
const policy = (name: string) => sql.split(`CREATE POLICY ${name} `)[1]?.split(";")[0] ?? "";
describe("permissões de casos do professor", () => {
 it("limita a leitura ao autor, à equipe de ensino e aos alunos das turmas do autor", () => {
  expect(scoped).toContain("CREATE POLICY detective_read ON public.detective_cases\n  FOR SELECT TO authenticated USING (public.detective_case_visible(created_by))");
  expect(scoped).toContain("auth.uid() = _author");
  expect(scoped).toContain("public.is_staff(auth.uid())");
  expect(scoped).toContain("me.status = 'approved'");
 });
 it("não deixa qualquer conta ler todas as escolas, mas mantém os nomes para o cadastro", () => {
  expect(scoped).toContain('DROP POLICY IF EXISTS "signed-in users read schools"');
  expect(scoped).toContain("USING (public.school_visible(id))");
  expect(scoped).toContain("RETURNS TABLE(id uuid, name text)");
  expect(scoped).toContain("REVOKE EXECUTE ON FUNCTION public.registration_schools() FROM public, anon");
 });
 it("exige professor e autoria na criação", () => { expect(policy("detective_create")).toContain("created_by = auth.uid() AND public.is_staff(auth.uid())"); });
 it.each(["detective_update", "detective_delete"])("restringe %s ao professor autor ou administrador", name => { expect(policy(name)).toContain("created_by = auth.uid() AND public.is_staff(auth.uid())"); expect(policy(name)).toContain("public.has_role(auth.uid(), 'admin')"); });
 it("não permite alterar autoria", () => { expect(sql).toContain("NEW.created_by <> OLD.created_by THEN RAISE EXCEPTION"); });
});
