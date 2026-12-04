export const MILLION_LADDER = [1000, 2000, 3000, 4000, 5000, 10000, 20000, 30000, 40000, 50000, 100000, 200000, 300000, 500000, 1000000];

export function millionPrizes(count: number) {
  if (count === 15) return [...MILLION_LADDER];
  return Array.from({ length: count }, (_, index) => MILLION_LADDER[Math.round(index * 14 / Math.max(1, count - 1))]);
}

export function eliminateTwo(options: string[], correctIndex: number, rand = Math.random) {
  const wrong = options.map((_, index) => index).filter((index) => index !== correctIndex);
  const shuffled = [...wrong].sort(() => rand() - 0.5);
  return new Set(shuffled.slice(0, Math.min(2, wrong.length)));
}

export const millionPrizeLabel = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
