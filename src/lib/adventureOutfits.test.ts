import { expect, it } from "vitest";
import { historicalOutfit, equippedId } from "./adventureOutfits";
it("roupas acompanham o período: peles, metais, medieval, ciência e laboratório", () => {
  expect([0, 2, 5, 7, 10].map(i => historicalOutfit(i).kind)).toEqual(["hide", "armor", "robe", "waistcoat", "labcoat"]);
});
it("preserva itens salvos em formatos antigos e atuais", () => {
  expect(equippedId("outfit_heroi")).toBe("outfit_heroi");
  expect(equippedId({ id: "outfit_formal" })).toBe("outfit_formal");
  expect(equippedId(null)).toBeUndefined();
});