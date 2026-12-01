import { describe, expect, it } from "vitest";
import { addChild, cleanTree, flattenTree, indentNode, outdentNode, removeNode, type Subtopic } from "./subtopicTree";

const n = (title: string, children: Subtopic[] = []): Subtopic => ({ id: title, title, content: "", children });

describe("subtopic tree", () => {
  it("supports unlimited sub-levels with numbering", () => {
    let t = [n("A")];
    for (let d = 0; d < 5; d++) { t = addChild(t, Array(d + 1).fill(0)); }
    expect(flattenTree(t).map((x) => x.number)).toEqual(["1", "1.1", "1.1.1", "1.1.1.1", "1.1.1.1.1", "1.1.1.1.1.1"]);
  });
  it("deletes an item with all its sub-levels", () => {
    const t = removeNode([n("A", [n("B", [n("C")])]), n("D")], [0]);
    expect(flattenTree(t).map((x) => x.node.title)).toEqual(["D"]);
  });
  it("inserts the provided item inside the selected module topic", () => {
    const item = n("Novo subtópico");
    const t = addChild([n("Módulo escolhido")], [0], item);
    expect(t[0].children?.[0]).toBe(item);
    expect(flattenTree(t).map((x) => x.number)).toEqual(["1", "1.1"]);
  });
  it("indents and outdents", () => {
    const ind = indentNode([n("A"), n("B")], [1]);
    expect(ind[0].children?.[0].title).toBe("B");
    expect(outdentNode(ind, [0, 0]).map((x) => x.title)).toEqual(["A", "B"]);
  });
  it("drops untitled items when saving", () => {
    expect(flattenTree(cleanTree([n("A", [n(" ")])])).length).toBe(1);
  });
});

describe("numeração digitada pelo professor", () => {
  it("não duplica o número quando o título já começa com ele", async () => {
    const { subtopicLabel, hasOwnNumber } = await import("./subtopicTree");
    expect(subtopicLabel("1", "1.1 Conceito de Química")).toBe("1.1 Conceito de Química");
    expect(hasOwnNumber("1.1 Conceito de Química")).toBe(true);
  });
  it("adiciona a numeração automática quando o título não tem número", async () => {
    const { subtopicLabel, hasOwnNumber } = await import("./subtopicTree");
    expect(subtopicLabel("2", "Matéria")).toBe("2. Matéria");
    expect(hasOwnNumber("3 estados da matéria")).toBe(true);
    expect(hasOwnNumber("H2O e misturas")).toBe(false);
  });
});
