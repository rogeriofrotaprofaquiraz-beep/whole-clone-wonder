export type HistoricalOutfit =
  | "hide" | "linen" | "bronze" | "iron" | "toga" | "hanfu" | "alchemist"
  | "baroque" | "georgian" | "regency" | "victorian" | "labcoat";

/** Traje histórico de cada era, na ordem de CHEMISTRY_ERAS. */
const ERA_OUTFITS: { kind: HistoricalOutfit; label: string }[] = [
  { kind: "hide", label: "Pele de animal amarrada e faixas de couro nos pés (Pré-História)" },
  { kind: "linen", label: "Túnica de linho com cinto de couro e sandálias (Neolítico)" },
  { kind: "bronze", label: "Saiote de lã, peitoral e braceletes de bronze" },
  { kind: "iron", label: "Túnica com cota de malha e capacete de ferro" },
  { kind: "toga", label: "Túnica e manto drapeado da Antiguidade" },
  { kind: "hanfu", label: "Hanfu de seda com faixa e chapéu da China medieval" },
  { kind: "alchemist", label: "Manto de alquimista com capuz e avental" },
  { kind: "baroque", label: "Casaca longa, gravata de renda e peruca (século XVII)" },
  { kind: "georgian", label: "Casaca, colete bordado e meias até o joelho (século XVIII)" },
  { kind: "georgian", label: "Casaca de Lavoisier com colete e punhos de renda" },
  { kind: "regency", label: "Fraque escuro e gravata alta (início do século XIX)" },
  { kind: "victorian", label: "Sobrecasaca e colete do século XIX" },
  { kind: "victorian", label: "Sobrecasaca, colete e gravata-borboleta (1869)" },
  { kind: "labcoat", label: "Jaleco de laboratório sobre terno (1897)" },
  { kind: "labcoat", label: "Jaleco de laboratório e gravata (1911)" },
];

export function historicalOutfit(eraIndex: number): { kind: HistoricalOutfit; label: string } {
  const index = ((eraIndex % ERA_OUTFITS.length) + ERA_OUTFITS.length) % ERA_OUTFITS.length;
  return ERA_OUTFITS[index];
}

export function equippedId(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return undefined;
}
