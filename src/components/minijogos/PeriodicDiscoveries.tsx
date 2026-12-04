import { CHEMISTRY_ERAS } from "@/lib/chemistryEras";
import { PERIODIC_CELLS, visibleElement } from "@/lib/periodicDiscoveries";

export default function PeriodicDiscoveries({ discoveredIds }: { discoveredIds: string[] }) {
  const symbols = CHEMISTRY_ERAS.filter((era) => discoveredIds.includes(era.id)).map((era) => era.element.symbol);
  return (
    <section aria-label="Tabela periódica das descobertas" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">Tabela das descobertas</h3>
        <span className="text-xs text-muted-foreground">{new Set(symbols).size}/118 elementos</span>
      </div>
      <div className="rounded-lg border border-border bg-background/70 p-1 sm:p-2">
        <div className="grid w-full gap-0.5 [grid-template-columns:repeat(18,minmax(0,1fr))]" role="grid" aria-label="Os espaços vazios são preenchidos ao descobrir elementos">
          {PERIODIC_CELLS.map((cell) => {
            const visible = visibleElement(cell, symbols);
            return (
              <div
                key={cell.number}
                role="gridcell"
                aria-label={visible ? `${visible}, elemento descoberto` : `Espaço vazio do elemento ${cell.number}`}
                title={visible ? `${cell.number} · ${visible}` : "Descubra este elemento na aventura"}
                className={`flex h-6 items-center justify-center rounded border text-[9px] font-black sm:h-9 sm:text-xs ${visible ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-muted/20 text-transparent"}`}
                style={{ gridColumn: cell.column, gridRow: cell.row }}
              >
                {visible || "·"}
              </div>
            );
          })}
          <span className="col-start-3 row-start-6 self-center text-center text-[9px] text-muted-foreground">57–71</span>
          <span className="col-start-3 row-start-7 self-center text-center text-[9px] text-muted-foreground">89–103</span>
          <span className="col-start-1 col-span-3 row-start-8 self-center text-right text-[9px] text-muted-foreground">Lantanídeos</span>
          <span className="col-start-1 col-span-3 row-start-9 self-center text-right text-[9px] text-muted-foreground">Actinídeos</span>
        </div>
      </div>
    </section>
  );
}
