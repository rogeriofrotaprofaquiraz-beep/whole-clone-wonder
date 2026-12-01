import { describe, expect, it } from "vitest";
import { addChecklistItem, checklistItems, removeChecklistItem, renameChecklistItem, saveChecklistItems } from "./publishChecklist";

describe("itens personalizados do checklist", () => {
  it("insere, edita e exclui um item", () => {
    const added = addChecklistItem([], "  Conferir referências  ", "item-1");
    expect(added).toEqual([{ id: "item-1", label: "Conferir referências", done: false }]);
    expect(renameChecklistItem(added, "item-1", "Referências revisadas")[0].label).toBe("Referências revisadas");
    expect(removeChecklistItem(added, "item-1")).toEqual([]);
  });

  it("persiste os itens sem apagar as outras configurações da aula", () => {
    const settings = saveChecklistItems({ __summary_hidden: "1", hero: "imagem.png" }, [{ id: "item-1", label: "Conferir links", done: true }]);
    expect(settings.__summary_hidden).toBe("1");
    expect(settings.hero).toBe("imagem.png");
    expect(checklistItems(settings)).toEqual([{ id: "item-1", label: "Conferir links", done: true }]);
  });
});
