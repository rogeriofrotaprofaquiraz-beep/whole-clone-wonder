import { describe, expect, it } from "vitest";
import { addChecklistItem, checklistItems, removeChecklistItem, renameChecklistItem, saveChecklistItems, subtopicChecklist, saveSubtopicChecklist } from "./publishChecklist";

describe("itens personalizados do checklist", () => {
  it("inclui todos os subtópicos e subníveis na ordem da estrutura", () => {
    const tree = [{ id: "a", title: "Matéria", content: "", children: [{ id: "b", title: "Estados", content: "", children: [{ id: "c", title: "Sólido", content: "" }] }] }, { id: "d", title: "Energia", content: "" }];
    expect(subtopicChecklist(tree).map(item => [item.id, item.number])).toEqual([["a", "1"], ["b", "1.1"], ["c", "1.1.1"], ["d", "2"]]);
  });

  it("mantém a marcação pelo identificador sem alterar slides ou imagens", () => {
    const settings = saveSubtopicChecklist({ hero: "capa.png", __publish_checklist: "[]" }, [{ id: "a", done: true }, { id: "b", done: false }]);
    const items = [{ id: "b", title: "Energia", content: "" }, { id: "a", title: "Matéria renomeada", content: "" }];
    expect(subtopicChecklist(items, settings).map(item => item.done)).toEqual([false, true]);
    expect(settings.hero).toBe("capa.png");
    expect(settings.__publish_checklist).toBe("[]");
    expect(subtopicChecklist(items.slice(0, 1), settings).map(item => item.id)).toEqual(["b"]);
  });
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
