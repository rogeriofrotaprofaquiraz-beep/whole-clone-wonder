// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { clearSchoolInvite, rememberSchoolInvite, schoolInviteCode, schoolInviteUrl } from "./schoolInvite";

describe("convite escolar", () => {
  beforeEach(() => { localStorage.clear(); window.history.replaceState({}, "", "/"); });
  it("mantém o convite do QR code após voltar para a entrada", () => {
    window.history.replaceState({}, "", "/escola?join=abc123");
    expect(rememberSchoolInvite()).toBe("ABC123");
    window.history.replaceState({}, "", "/");
    expect(rememberSchoolInvite()).toBe("ABC123");
    clearSchoolInvite();
    expect(rememberSchoolInvite()).toBe("");
  });
  it("gera link de cadastro com o mesmo código da turma", () => {
    const url = schoolInviteUrl("https://escola.example", " abc123 ");
    expect(url).toBe("https://escola.example/escola?join=ABC123");
    expect(schoolInviteCode(new URL(url).search)).toBe("ABC123");
  });
});