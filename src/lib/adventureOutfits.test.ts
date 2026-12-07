import { expect, it } from "vitest";
import { historicalOutfit, equippedId } from "./adventureOutfits";
it("cada era tem um traje do seu período: peles, linho, bronze, ferro, Antiguidade, China, alquimia, séculos XVII–XIX e laboratório", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 13].map(i => historicalOutfit(i).kind))
    .toEqual(["hide", "linen", "bronze", "iron", "toga", "hanfu", "alchemist", "baroque", "georgian", "regency", "victorian", "labcoat"]);
});
it("no segundo ciclo o traje volta ao da mesma era", () => {
  expect(historicalOutfit(15).kind).toBe("hide");
});
it("preserva itens salvos em formatos antigos e atuais", () => {
  expect(equippedId("outfit_heroi")).toBe("outfit_heroi");
  expect(equippedId({ id: "outfit_formal" })).toBe("outfit_formal");
  expect(equippedId(null)).toBeUndefined();
});
