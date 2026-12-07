import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { elementInfo } from "@/lib/adventureProgress";
import { TECHNOLOGY_PERIODS, TECHNOLOGY_TREE, civilizationComplete, nextTechnology, technologyCode, type AdventureTechnology } from "@/lib/adventureTechnology";

type Props = {
  completedIds: string[];
  revealedElements: string[];
  canDevelop: boolean;
  developedThisRound: boolean;
  onDevelop: () => void;
};

function MaterialList({ item }: { item: AdventureTechnology }) {
  if (item.materials.length === 0) return <p className="text-sm text-muted-foreground">Nenhum material: comece explorando e reunindo o que a natureza oferece.</p>;
  return <ul className="flex flex-wrap gap-2" aria-label={`Materiais para ${item.name}`}>
    {item.materials.map((entry) => <li key={entry.name} className="rounded-md bg-muted px-2 py-1 text-xs font-semibold text-foreground">{entry.amount}× {entry.name}</li>)}
  </ul>;
}

function RelatedElements({ item, revealedElements }: { item: AdventureTechnology; revealedElements: string[] }) {
  if (!item.elementSymbols?.length) return null;
  const symbols = [...new Set(item.elementSymbols)];
  return <div className="space-y-1">
    <p className="text-xs font-bold text-muted-foreground">Elementos relacionados</p>
    <ul className="flex flex-wrap gap-1">{symbols.map((symbol) => {
      const revealed = revealedElements.includes(symbol);
      return <li key={symbol}><Badge variant={revealed ? "default" : "outline"} title={revealed ? "Elemento já revelado" : "Aguardando sua vez na sequência histórica"}>{symbol} · {elementInfo(symbol)?.name ?? symbol}{revealed ? " ✓" : " 🔒"}</Badge></li>;
    })}</ul>
  </div>;
}

export default function AdventureTechnologyTree({ completedIds, revealedElements, canDevelop, developedThisRound, onDevelop }: Props) {
  const current = nextTechnology(completedIds);
  const complete = civilizationComplete(completedIds);
  return <Card className="space-y-4 border-primary/40 p-4" aria-label="Árvore de evolução da civilização">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><Badge variant="secondary">🌳 Árvore da civilização</Badge><h3 className="mt-2 text-lg font-black text-foreground">Da sobrevivência à tecnologia nuclear</h3><p className="text-sm text-muted-foreground">Desenvolva uma tecnologia por rodada, sempre na sequência. Isso não consome recursos nem altera seus Átomos.</p></div>
      <Badge variant="outline">{completedIds.length}/{TECHNOLOGY_TREE.length} tecnologias</Badge>
    </div>

    {complete ? <div role="status" className="rounded-lg border border-primary bg-primary/10 p-4"><p className="font-black text-primary">🏙️ Civilização tecnológica completa!</p><p className="text-sm text-foreground">Você desenvolveu todas as etapas. Continue as rodadas para revelar elementos e revisar as eras.</p></div> : current && <section className="space-y-3 rounded-lg bg-muted/50 p-4" aria-label={`Tecnologia atual: ${current.name}`}>
      <div className="flex flex-wrap items-center gap-2"><span className="text-3xl" aria-hidden>{current.icon}</span><div><p className="text-xs font-bold uppercase tracking-wide text-primary">Tecnologia {technologyCode(TECHNOLOGY_TREE.indexOf(current))} · {current.period}</p><h4 className="text-xl font-black text-foreground">{current.name}</h4></div></div>
      {current.available && <div><p className="mb-1 text-xs font-bold text-muted-foreground">Recursos disponíveis</p><ul className="flex flex-wrap gap-1">{current.available.map((name) => <li key={name}><Badge variant="outline">{name}</Badge></li>)}</ul></div>}
      <div><p className="mb-1 text-xs font-bold text-muted-foreground">Materiais</p><MaterialList item={current} /></div>
      {current.production && <p className="rounded-md bg-background p-2 font-mono text-xs font-bold text-foreground">{current.production}</p>}
      <div><p className="mb-1 text-xs font-bold text-muted-foreground">Libera</p><ul className="flex flex-wrap gap-1">{current.unlocks.map((name) => <li key={name}><Badge variant="secondary">{name}</Badge></li>)}</ul></div>
      <RelatedElements item={current} revealedElements={revealedElements} />
      <Button className="h-auto w-full whitespace-normal py-3 text-center leading-snug" disabled={!canDevelop || developedThisRound} onClick={onDevelop}>{developedThisRound ? "Avance de era para liberar esta tecnologia" : canDevelop ? `${current.icon} Desenvolver ${current.name}` : "Conclua o desafio desta era para desenvolver"}</Button>
    </section>}

    <details className="rounded-lg border border-border p-3">
      <summary className="cursor-pointer text-sm font-bold text-foreground">Ver a progressão completa e as tecnologias anteriores</summary>
      <div className="mt-4 space-y-4">{TECHNOLOGY_PERIODS.map((period) => <section key={period} aria-label={period}>
        <h4 className="mb-2 text-sm font-black text-primary">{period}</h4>
        <ol className="space-y-2">{TECHNOLOGY_TREE.map((item, index) => ({ item, index })).filter(({ item }) => item.period === period).map(({ item, index }) => {
          const done = completedIds.includes(item.id);
          const available = current?.id === item.id;
          return <li key={item.id} className={`flex items-start gap-3 rounded-md border p-2 ${done ? "border-primary/50 bg-primary/5" : available ? "border-primary" : "border-border opacity-70"}`}>
            <span className="text-xl" aria-hidden>{done ? "✅" : available ? item.icon : "🔒"}</span>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold text-foreground">{technologyCode(index)} · {item.name}</p><p className="text-xs text-muted-foreground">{done ? "Desenvolvida" : available ? "Próxima etapa" : `Exige ${TECHNOLOGY_TREE[index - 1]?.name ?? "iniciar a jornada"}`}</p></div>
          </li>;
        })}</ol>
      </section>)}</div>
    </details>
  </Card>;
}
