import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
const sql = readFileSync("drizzle/migrations/0037_teacher_detective_cases.sql", "utf8");
const policy = (name: string) => sql.split(`CREATE POLICY ${name} `)[1]?.split(";")[0] ?? "";
describe("permissões de casos do professor", () => {
 it("permite leitura para alunos autenticados", () => { expect(policy("detective_read")).toContain("FOR SELECT TO authenticated USING (true)"); });
 it("exige professor e autoria na criação", () => { expect(policy("detective_create")).toContain("created_by = auth.uid() AND public.is_staff(auth.uid())"); });
 it.each(["detective_update", "detective_delete"])("restringe %s ao professor autor ou administrador", name => { expect(policy(name)).toContain("created_by = auth.uid() AND public.is_staff(auth.uid())"); expect(policy(name)).toContain("public.has_role(auth.uid(), 'admin')"); });
 it("não permite alterar autoria", () => { expect(sql).toContain("NEW.created_by <> OLD.created_by THEN RAISE EXCEPTION"); });
});
