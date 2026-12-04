import { describe, expect, it } from "vitest";
import { CHEMISTRY_ERAS } from "./chemistryEras";
import { ERA_STORIES, ERA_TOOLS, eraStory, eraTool } from "./eraStories";

describe("história e ferramentas das eras", () => {
  it("cada uma das 15 fases conta quando ocorreu, consequências, melhorias e uma curiosidade", () => {
    expect(Object.keys(ERA_STORIES)).toHaveLength(15);
    for (const era of CHEMISTRY_ERAS) {
      const story = eraStory(era);
      expect(story.when.length).toBeGreaterThan(20);
      expect(story.story.length).toBeGreaterThan(60);
      expect(story.impact.length).toBeGreaterThan(40);
      expect(story.improvements.length).toBeGreaterThan(30);
      expect(story.curiosity.length).toBeGreaterThan(30);
    }
  });

  it("cada fase permite montar uma ferramenta própria para usar no cenário", () => {
    expect(Object.keys(ERA_TOOLS)).toHaveLength(15);
    expect(new Set(Object.values(ERA_TOOLS).map((tool) => tool.id)).size).toBe(15);
    for (const era of CHEMISTRY_ERAS) {
      expect(eraTool(era).name.length).toBeGreaterThan(3);
      expect(eraTool(era).action.length).toBeGreaterThan(5);
    }
    expect(eraTool("fogo")).toMatchObject({ id: "tocha-galho", model: "torch" });
  });
});
