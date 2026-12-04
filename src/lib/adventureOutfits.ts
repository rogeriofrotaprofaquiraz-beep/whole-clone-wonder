export type HistoricalOutfit = "hide" | "tunic" | "armor" | "robe" | "waistcoat" | "labcoat";
export function historicalOutfit(eraIndex: number): { kind: HistoricalOutfit; label: string } {
  if (eraIndex === 0) return { kind: "hide", label: "Vestimenta de peles" };
  if (eraIndex === 2 || eraIndex === 3) return { kind: "armor", label: "Túnica e proteção de metal" };
  if (eraIndex <= 4) return { kind: "tunic", label: "Túnica da Antiguidade" };
  if (eraIndex <= 6) return { kind: "robe", label: "Manto medieval" };
  if (eraIndex <= 9) return { kind: "waistcoat", label: "Casaco e colete histórico" };
  return { kind: "labcoat", label: "Traje de laboratório do século XIX" };
}

export function equippedId(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return undefined;
}