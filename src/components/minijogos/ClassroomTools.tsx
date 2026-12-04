import { useGameState } from "@/components/game/GameCheckpoint";
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    o.frequency.value = 880;
    o.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
  } catch { /* sem áudio */ }
}

function Team({ color, name, setName, score, setScore }: { color: string; name: string; setName: (v: string) => void; score: number; setScore: (n: number) => void }) {
  return (
    <Card className="space-y-2 p-3 text-center" style={{ borderTop: `8px solid ${color}` }}>
      <Input className="text-center font-bold" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome da equipe" />
      <p className="text-6xl font-black tabular-nums text-foreground" aria-label={`Pontos ${name}`}>{String(score).padStart(2, "0")}</p>
      <div className="flex justify-center gap-2">
        <Button variant="outline" size="lg" aria-label={`Tirar ponto ${name}`} onClick={() => setScore(Math.max(0, score - 1))}>−</Button>
        <Button size="lg" aria-label={`Dar ponto ${name}`} onClick={() => setScore(score + 1)}>+</Button>
      </div>
    </Card>
  );
}

function Timer() {
  const [total, setTotal] = useGameState("ClassroomTools.Timer.total", 300);
  const [left, setLeft] = useGameState("ClassroomTools.Timer.left", 300);
  const [running, setRunning] = useGameState("ClassroomTools.Timer.running", false);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { setRunning(false); beep(); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, left]);
  const preset = (m: number) => { setRunning(false); setTotal(m * 60); setLeft(m * 60); };
  return (
    <Card className="space-y-3 p-4 text-center">
      <h3 className="font-bold text-foreground">⏱️ Cronômetro</h3>
      <p className={`text-6xl font-black tabular-nums ${left <= 10 ? "text-destructive" : "text-foreground"}`} aria-label="Cronômetro">{fmt(left)}</p>
      <div className="flex flex-wrap justify-center gap-1">
        {[1, 3, 5, 10].map((m) => <Button key={m} size="sm" variant={total === m * 60 ? "secondary" : "outline"} onClick={() => preset(m)}>{m} min</Button>)}
      </div>
      <div className="flex justify-center gap-2">
        <Button onClick={() => setRunning(!running)} disabled={left <= 0}>{running ? "⏸ Pausar" : "▶ Iniciar"}</Button>
        <Button variant="outline" onClick={() => { setRunning(false); setLeft(total); }}>↺ Reiniciar</Button>
      </div>
    </Card>
  );
}

const DICE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
function Dice() {
  const [v, setV] = useGameState("ClassroomTools.Dice.v", 1);
  const [rolling, setRolling] = useState(false);
  const roll = () => {
    setRolling(true);
    let k = 0;
    const id = setInterval(() => {
      setV(1 + Math.floor(Math.random() * 6));
      if (++k >= 8) { clearInterval(id); setRolling(false); }
    }, 80);
  };
  return (
    <Card className="space-y-2 p-4 text-center">
      <h3 className="font-bold text-foreground">🎲 Dado virtual</h3>
      <p className={`text-7xl leading-none text-foreground ${rolling ? "animate-spin" : ""}`} aria-label={`Dado: ${v}`}>{DICE[v - 1]}</p>
      <p className="text-2xl font-bold text-foreground">{v}</p>
      <Button onClick={roll} disabled={rolling}>Jogar dado</Button>
    </Card>
  );
}

function Coin() {
  const [side, setSide] = useGameState<"Cara" | "Coroa" | null>("ClassroomTools.Coin.side", null);
  const [spin, setSpin] = useState(false);
  const flip = () => {
    setSpin(true);
    setTimeout(() => { setSide(Math.random() < 0.5 ? "Cara" : "Coroa"); setSpin(false); }, 600);
  };
  return (
    <Card className="space-y-2 p-4 text-center">
      <h3 className="font-bold text-foreground">🪙 Moeda virtual</h3>
      <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary bg-muted text-3xl ${spin ? "animate-spin" : ""}`}>{side === "Coroa" ? "👑" : "⚛"}</div>
      <p className="text-2xl font-bold text-foreground" aria-label="Resultado da moeda">{spin ? "…" : side ?? "—"}</p>
      <Button onClick={flip} disabled={spin}>Jogar moeda</Button>
    </Card>
  );
}

const LIGHTS = [
  { key: "ok", label: "Silêncio", color: "#22c55e" },
  { key: "atencao", label: "Atenção", color: "#eab308" },
  { key: "alto", label: "Muito alto", color: "#ef4444" },
] as const;
type Light = (typeof LIGHTS)[number]["key"];

function NoiseLight() {
  const [level, setLevel] = useState(0);
  const [limit, setLimit] = useGameState("ClassroomTools.NoiseLight.limit", 50);
  const [manual, setManual] = useGameState<Light | null>("ClassroomTools.NoiseLight.manual", "ok");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef<() => void>();

  useEffect(() => () => stop.current?.(), []);

  const listen = async () => {
    if (listening) { stop.current?.(); setListening(false); setManual("ok"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let raf = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += (v - 128) ** 2;
        setLevel(Math.min(100, Math.round(Math.sqrt(sum / data.length) * 4)));
        raf = requestAnimationFrame(tick);
      };
      tick();
      stop.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); ctx.close(); };
      setManual(null); setListening(true); setError(null);
    } catch {
      setError("O microfone não foi liberado. Use os botões para mudar a cor.");
    }
  };

  const current: Light = manual ?? (level >= limit ? "alto" : level >= limit * 0.6 ? "atencao" : "ok");
  return (
    <Card className="space-y-3 p-4 text-center">
      <h3 className="font-bold text-foreground">🚦 Semáforo de barulho</h3>
      <div className="mx-auto flex w-20 flex-col gap-2 rounded-2xl bg-foreground p-2">
        {LIGHTS.map((l) => (
          <span key={l.key} className="h-14 w-14 self-center rounded-full transition" style={{ background: l.color, opacity: current === l.key ? 1 : 0.2, boxShadow: current === l.key ? `0 0 24px ${l.color}` : "none" }} />
        ))}
      </div>
      <p className="text-xl font-black text-foreground" aria-label="Nível de barulho">{LIGHTS.find((l) => l.key === current)!.label.toUpperCase()}</p>
      <Button variant={listening ? "secondary" : "default"} onClick={listen}>{listening ? "Parar microfone" : "🎤 Ouvir a turma"}</Button>
      {listening && (
        <div className="space-y-1 text-left">
          <p className="text-xs text-muted-foreground">Volume agora: {level} · Limite: {limit}</p>
          <Slider value={[limit]} min={10} max={100} step={5} onValueChange={([v]) => setLimit(v)} aria-label="Limite de barulho" />
        </div>
      )}
      {!listening && (
        <div className="flex justify-center gap-1">
          {LIGHTS.map((l) => <Button key={l.key} size="sm" variant="outline" onClick={() => setManual(l.key)}>{l.label}</Button>)}
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </Card>
  );
}

export default function ClassroomTools() {
  const [a, setA] = useGameState("ClassroomTools.ClassroomTools.a", 0);
  const [b, setB] = useGameState("ClassroomTools.ClassroomTools.b", 0);
  const [nameA, setNameA] = useGameState("ClassroomTools.ClassroomTools.nameA", "Equipe A");
  const [nameB, setNameB] = useGameState("ClassroomTools.ClassroomTools.nameB", "Equipe B");
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Ferramentas para o professor conduzir qualquer jogo em sala: placar das equipes, cronômetro, dado, moeda e semáforo de barulho.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Team color="#3b82f6" name={nameA} setName={setNameA} score={a} setScore={setA} />
        <div className="flex items-center justify-center">
          <Button variant="ghost" onClick={() => { setA(0); setB(0); }}>Zerar placar</Button>
        </div>
        <Team color="#ef4444" name={nameB} setName={setNameB} score={b} setScore={setB} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Timer />
        <NoiseLight />
        <Dice />
        <Coin />
      </div>
    </div>
  );
}
