import { describe, expect, it } from "vitest";
import { elementHeroStyle } from "../../supabase/functions/_shared/elementHeroStyle";

describe("element-specific hero generation", () => {
  it("keeps iron's symbol and identity instead of using another element", () => {
    const prompt = elementHeroStyle({ symbol: "Fe", name: "Ferro", heroName: "Ferrum", description: "Controle magnético" });
    expect(prompt).toContain('chemical symbol "Fe"');
    expect(prompt).toContain("personifying Ferro");
    expect(prompt).toContain("known as Ferrum");
    expect(prompt).toContain("ELEMENT HERO CONTEXT: Controle magnético");
    expect(prompt).not.toContain('chemical symbol "C"');
  });
  it("builds a distinct chemical identity for carbon without invented hero metadata", () => {
    const prompt = elementHeroStyle({ symbol: "C", name: "Carbono" });
    expect(prompt).toContain('chemical symbol "C"');
    expect(prompt).toContain("specific to Carbono");
    expect(prompt).not.toContain("known as");
    expect(prompt).not.toContain("undefined");
  });
});