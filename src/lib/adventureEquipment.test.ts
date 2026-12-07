import { describe, expect, it } from "vitest";
import { ELEMENT_HISTORY } from "./adventureProgress";
import { EQUIPMENT_MILESTONES, assemblyMatches, completeEquipment, equipmentAvailable, missingEquipmentElements } from "./adventureEquipment";

function equipment(id: string) {
  const item = EQUIPMENT_MILESTONES.find((entry) => entry.id === id);
  if (!item) throw new Error(`Missing equipment: ${id}`);
  return item;
}

describe("objetivos dos elementos", () => {
  it("libera o painel solar somente após descobrir todos os elementos relacionados", () => {
    const solar = equipment("solar-silicio");
    expect(solar.symbols).toEqual(["Si", "B", "P", "Cu"]);
    expect(equipmentAvailable(solar, ["Si", "B", "Cu"])).toBe(false);
    expect(missingEquipmentElements(solar, ["Si", "B", "Cu"])).toEqual(["P"]);
    expect(equipmentAvailable(solar, ["Si", "B", "P", "Cu"])).toBe(true);
  });
  it("liga o borossilicato ao boro, silício e oxigênio, sem usar o elemento puro como frasco", () => {
    const glass = equipment("borossilicato");
    expect(glass.symbols).toEqual(["B", "Si", "O"]);
    expect(assemblyMatches(glass, ["silica", "boro", "frasco"])).toBe(true);
    expect(assemblyMatches(glass, ["silica", "boro-metal", "frasco"])).toBe(false);
  });
  it("máquina de raios X não exige rádio e a unidade Curie depende de materiais do equipamento", () => {
    expect(equipment("raios-x").symbols).toEqual(["W", "Cu", "Pb"]);
    expect(equipment("curie-radiologia").symbols).toEqual(["W", "Cu", "Pb", "Fe"]);
    expect(equipmentAvailable(equipment("curie-radiologia"), ["W", "Cu", "Pb", "Fe"])).toBe(true);
  });
  it("recusa componentes extras, faltantes ou repetidos", () => {
    const solar = equipment("solar-silicio");
    expect(assemblyMatches(solar, ["celula", "dopagem"])).toBe(false);
    expect(assemblyMatches(solar, ["celula", "dopagem", "contatos", "carvao"])).toBe(false);
    expect(assemblyMatches(solar, ["celula", "celula", "contatos"])).toBe(false);
  });
  it("salva montagem correta uma vez e preserva progresso anterior sem modificar descobertas", () => {
    const solar = equipment("solar-silicio");
    const elements = ["Si", "B", "P", "Cu"];
    const saved = completeEquipment(["grafite"], solar, elements, ["celula", "contatos", "dopagem"]);
    expect(saved).toEqual(["grafite", "solar-silicio"]);
    expect(completeEquipment(saved, solar, elements, ["celula", "contatos", "dopagem"])).toBe(saved);
    expect(elements).toEqual(["Si", "B", "P", "Cu"]);
  });
  it("não salva montagem com elementos bloqueados ou combinação incorreta", () => {
    const solar = equipment("solar-silicio");
    expect(completeEquipment([], solar, ["Si"], ["celula", "contatos", "dopagem"])).toEqual([]);
    expect(completeEquipment([], solar, solar.symbols, ["celula", "carvao", "dopagem"])).toEqual([]);
  });
  it("bomba atômica e descobertas radioativas são apenas registros históricos, sem montagem", () => {
    for (const id of ["nuclear-historia", "curie-descobertas"]) {
      const item = equipment(id);
      expect(item.kind).toBe("history");
      expect(item.parts).toEqual([]);
      expect(item.distractors).toEqual([]);
      expect(assemblyMatches(item, [])).toBe(false);
      expect(completeEquipment([], item, item.symbols, [])).toEqual([id]);
    }
  });
  it("mantém objetivos em ordem de aplicação com símbolos válidos e identidades únicas", () => {
    expect(new Set(EQUIPMENT_MILESTONES.map((item) => item.id)).size).toBe(EQUIPMENT_MILESTONES.length);
    expect(EQUIPMENT_MILESTONES.every((item, index) => index === 0 || item.year >= EQUIPMENT_MILESTONES[index - 1].year)).toBe(true);
    expect(EQUIPMENT_MILESTONES.flatMap((item) => item.symbols).every((symbol) => ELEMENT_HISTORY.some((element) => element.symbol === symbol))).toBe(true);
  });
});