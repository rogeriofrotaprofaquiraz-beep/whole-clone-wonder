import { describe, expect, it } from "vitest";
import { buildSlides } from "./TopicSlideDeck";

describe("sequência automática das aulas", () => {
  it("mantém os dados e a revisão dos slides existentes ao oferecer a nova conversão", () => {
    const slides = buildSlides(
      { simple: "A matéria possui massa e ocupa lugar." },
      [{ id: "sub-1", title: "Estado gasoso", content: "Os gases não têm forma nem volume fixos.", image_url: "gas.png", children: [] }],
      "capa.png",
    );

    expect(slides).toHaveLength(3);
    expect(slides[0]).toEqual({ title: "Ideia principal", emoji: "💡", lines: ["A matéria possui massa e ocupa lugar."], image: "capa.png" });
    expect(slides[1]).toMatchObject({
      id: "subtopic-sub-1",
      title: "1. Estado gasoso",
      emoji: "🌿",
      lines: ["Os gases não têm forma nem volume fixos."],
      image: "gas.png",
      status: "postado",
      sourceItemId: "subtopic:sub-1",
      sourceItemKind: "subtopic",
    });
    expect(slides[2]).toMatchObject({ kind: "atividade", status: "postado", sourceItemId: "subtopic:sub-1", sourceAutoQuestion: true });
  });
});
