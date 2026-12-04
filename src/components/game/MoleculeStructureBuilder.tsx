import { useGameState } from "@/components/game/GameCheckpoint";
import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { analyzeStructure, atomLabels, cycleBond, VALENCE, type Bond, type PlacedAtom } from "@/lib/miniGames";

const W = 640;
const H = 380;
const R = 22;
const ATOMS = ["C", "H", "O", "N", "Cl"];
const atomColor = (el: string) => `hsl(var(--atom-${el.toLowerCase()}))`;

function freeSpot(atoms: PlacedAtom[]) {
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const x = 60 + col * 74 + (row % 2) * 30;
      const y = 50 + row * 70;
      if (atoms.every((a) => Math.hypot(a.x - x, a.y - y) > R * 2.4)) return { x, y };
    }
  }
  return { x: W / 2 + (Math.random() - 0.5) * 80, y: H / 2 + (Math.random() - 0.5) * 80 };
}

type Props = { target: Record<string, number>; onDone: (ok: boolean, why?: string) => void };

/** Monta a fórmula estrutural: átomos + ligações simples/duplas/triplas com alerta de valência. */
export default function MoleculeStructureBuilder({ target, onDone }: Props) {
  const [atoms, setAtoms] = useGameState<PlacedAtom[]>("MoleculeStructureBuilder.MoleculeStructureBuilder.atoms", []);
  const [bonds, setBonds] = useGameState<Bond[]>("MoleculeStructureBuilder.MoleculeStructureBuilder.bonds", []);
  const [selected, setSelected] = useGameState<number | null>("MoleculeStructureBuilder.MoleculeStructureBuilder.selected", null);
  const nextId = useRef(Math.max(0, ...atoms.map((atom) => atom.id)) + 1);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; moved: boolean } | null>(null);

  const report = useMemo(() => analyzeStructure(atoms, bonds, target), [atoms, bonds, target]);
  const labels = useMemo(() => atomLabels(atoms), [atoms]);
  const issueById = useMemo(() => Object.fromEntries(report.atomIssues.map((i) => [i.id, i])), [report]);

  const toSvg = (cx: number, cy: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return { x: W / 2, y: H / 2 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: Math.min(W - R, Math.max(R, p.x)), y: Math.min(H - R, Math.max(R, p.y)) };
  };

  const addAtom = (el: string, pos?: { x: number; y: number }) => {
    setAtoms((list) => [...list, { id: nextId.current++, el, ...(pos ?? freeSpot(list)) }]);
  };

  const tapAtom = (id: number) => {
    if (selected === null) return setSelected(id);
    if (selected === id) return setSelected(null);
    setBonds((b) => cycleBond(b, selected, id));
    setSelected(null);
  };

  const removeSelected = () => {
    if (selected === null) return;
    setAtoms((list) => list.filter((a) => a.id !== selected));
    setBonds((list) => list.filter((b) => b.a !== selected && b.b !== selected));
    setSelected(null);
  };

  const onAtomDown = (e: RPointerEvent<SVGGElement>, id: number) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const onAtomMove = (e: RPointerEvent<SVGGElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    d.moved = true;
    const p = toSvg(e.clientX, e.clientY);
    setAtoms((list) => list.map((a) => (a.id === d.id ? { ...a, ...p } : a)));
  };
  const onAtomUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) tapAtom(d.id);
  };

  const check = () => {
    const why = report.ok ? "Estrutura estável e completa!" : report.messages.join(" · ") || "Monte a molécula antes de conferir.";
    onDone(report.ok, why);
  };

  const byId = (id: number) => atoms.find((a) => a.id === id)!;

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap items-center">
        {ATOMS.map((el) => (
          <button
            key={el}
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("atom", el)}
            onClick={() => addAtom(el)}
            aria-label={`Adicionar ${el} (faz ${VALENCE[el]} ${VALENCE[el] === 1 ? "ligação" : "ligações"})`}
            className="relative w-12 h-12 rounded-full font-bold text-primary-foreground shadow-md cursor-grab select-none"
            style={{ background: `radial-gradient(circle at 35% 30%, hsl(var(--background) / 0.55), ${atomColor(el)} 55%)` }}
          >
            {el}
            <span className="absolute -bottom-1 -right-1 rounded-full bg-card text-foreground border border-border text-[10px] w-5 h-5 flex items-center justify-center">
              {VALENCE[el]}
            </span>
          </button>
        ))}
        <span className="text-xs text-muted-foreground">Toque num átomo e depois em outro para ligar. Toque na ligação para trocar simples → dupla → tripla → remover.</span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-xl border-2 border-dashed border-border bg-card touch-none select-none"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const el = e.dataTransfer.getData("atom");
          if (el) addAtom(el, toSvg(e.clientX, e.clientY));
        }}
        onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
      >
        <defs>
          {ATOMS.map((el) => (
            <radialGradient key={el} id={`atom-grad-${el}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="hsl(var(--background))" stopOpacity="0.85" />
              <stop offset="45%" stopColor={atomColor(el)} />
              <stop offset="100%" stopColor={atomColor(el)} />
            </radialGradient>
          ))}
        </defs>
        {atoms.length === 0 && (
          <text x={W / 2} y={H / 2} textAnchor="middle" className="fill-muted-foreground text-sm">Arraste ou toque nos átomos acima</text>
        )}
        {bonds.map((b) => {
          const a = byId(b.a), c = byId(b.b);
          if (!a || !c) return null;
          const len = Math.hypot(c.x - a.x, c.y - a.y) || 1;
          const nx = -(c.y - a.y) / len, ny = (c.x - a.x) / len;
          const offsets = b.order === 1 ? [0] : b.order === 2 ? [-5, 5] : [-8, 0, 8];
          const warn = issueById[b.a] || issueById[b.b];
          return (
            <g key={`${b.a}-${b.b}`} className="cursor-pointer" onClick={() => setBonds((list) => cycleBond(list, b.a, b.b))}>
              {offsets.map((o) => (
                <line key={o} x1={a.x + nx * o} y1={a.y + ny * o} x2={c.x + nx * o} y2={c.y + ny * o}
                  stroke={warn ? "hsl(var(--bond-warn))" : "hsl(var(--bond))"} strokeWidth={4} strokeLinecap="round" />
              ))}
              <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="transparent" strokeWidth={22}>
                <title>{["", "Simples", "Dupla", "Tripla"][b.order]} — toque para trocar</title>
              </line>
            </g>
          );
        })}
        {atoms.map((a) => {
          const issue = issueById[a.id];
          const r = a.el === "H" ? R * 0.75 : R;
          return (
            <g
              key={a.id}
              role="button"
              tabIndex={0}
              aria-label={`${labels[a.id]}${issue ? `, ligações ${issue.have} de ${issue.need}` : ", completo"}`}
              className="cursor-pointer outline-none"
              onPointerDown={(e) => onAtomDown(e, a.id)}
              onPointerMove={onAtomMove}
              onPointerUp={onAtomUp}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapAtom(a.id); } if (e.key === "Delete") removeSelected(); }}
            >
              {issue && (
                <circle cx={a.x} cy={a.y} r={r + 7} fill="none" stroke={issue.have < issue.need ? "hsl(var(--bond-warn))" : "hsl(var(--destructive))"} strokeWidth={3} className="animate-pulse" />
              )}
              {selected === a.id && <circle cx={a.x} cy={a.y} r={r + 4} fill="none" stroke="hsl(var(--ring))" strokeWidth={3} strokeDasharray="4 3" />}
              <circle cx={a.x} cy={a.y} r={r} fill={`url(#atom-grad-${a.el})`} />
              <text x={a.x} y={a.y + 5} textAnchor="middle" className="fill-primary-foreground font-bold pointer-events-none" style={{ fontSize: a.el === "H" ? 13 : 15 }}>{a.el}</text>
              {issue && (
                <text x={a.x + r} y={a.y - r} textAnchor="middle" className="font-bold pointer-events-none" style={{ fontSize: 12, fill: issue.have < issue.need ? "hsl(var(--bond-warn))" : "hsl(var(--destructive))" }}>
                  {issue.have < issue.need ? `-${issue.need - issue.have}` : `+${issue.have - issue.need}`}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {atoms.length > 0 && (
        <div
          role="status"
          className={`rounded-lg border p-3 text-sm ${report.ok ? "border-primary bg-muted text-foreground" : "border-destructive/50 bg-destructive/10 text-foreground"}`}
        >
          {report.ok ? (
            <p className="font-semibold">✅ Ligações estáveis: todos os átomos completaram a valência.</p>
          ) : (
            <>
              <p className="font-semibold text-destructive">{report.stable ? "⚠️ Ligações estáveis, mas não é a molécula pedida" : "⚠️ Ligações instáveis"}</p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {report.messages.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        <Button onClick={check}>Conferir</Button>
        <Button variant="outline" disabled={selected === null} onClick={removeSelected}>Remover átomo</Button>
        <Button variant="outline" onClick={() => { setAtoms([]); setBonds([]); setSelected(null); }}>Limpar</Button>
      </div>
    </div>
  );
}
