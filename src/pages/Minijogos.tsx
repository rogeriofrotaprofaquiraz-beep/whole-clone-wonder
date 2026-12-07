import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { addCoins } from "@/lib/playerEconomy";
import MoleculeStructureBuilder from "@/components/game/MoleculeStructureBuilder";
import {
  coinsFor, MOLECULES, HUNT_ELEMENTS, PLANET, ESCAPE, CELLS, cellVoltage, rounds, norm, shuffle,
} from "@/lib/miniGames";
import {
  stopLetters, HANG_WORDS, WHO_ITEMS, TIMELINES, pickTimeline, DETECTIVE_CASES, KID_PICTURES, KID_MOLECULES, type DetectiveCase,
} from "@/lib/classroomGames";
import { StopRound, BalloonHangman, WhoAmI, TimelineOrder } from "@/components/minijogos/ClassGames";
import Detective from "@/components/minijogos/Detective";
import DetectiveCases from "@/components/minijogos/DetectiveCases";
import { KidMemory, KidInitial, KidCount, KidRead } from "@/components/minijogos/KidsKit";
import ClassroomTools from "@/components/minijogos/ClassroomTools";
import TeamRace from "@/components/minijogos/TeamRace";
import PuzzleMaker from "@/components/minijogos/PuzzleMaker";
import SecretWordGame from "@/components/minijogos/SecretWord";
import SecretRoom from "@/components/minijogos/SecretRoom";
import SchoolBingo from "@/components/minijogos/SchoolBingo";
import StudentGroups from "@/components/minijogos/StudentGroups";
import ConnectionMemory from "@/components/minijogos/ConnectionMemory";
import TrueFalseGame from "@/components/minijogos/TrueFalseGame";
import TugOfWar from "@/components/minijogos/TugOfWar";
import QuizShow from "@/components/minijogos/QuizShow";
import KnowledgeNaval from "@/components/minijogos/KnowledgeNaval";
import WheelGame from "@/components/minijogos/WheelGame";
import MillionShow from "@/components/minijogos/MillionShow";
import ErasAdventure from "@/components/minijogos/ErasAdventure";
import GameCheckpoint, { GameScope, useGameState, useGameMemo, useGameFinish } from "@/components/game/GameCheckpoint";
import { seededRandom, shuffleWith } from "@/lib/gameCheckpoint";

type GameKey = "moleculas" | "biologicas" | "caca" | "planeta" | "escape" | "pilhas" | "temperatura"
  | "stop" | "baloes" | "quemsou" | "linha" | "detetive" | "kids" | "placar" | "corrida" | "atividades"
  | "palavra" | "sala" | "bingo" | "sorteador" | "conexoes" | "verdadeiro" | "cabo" | "quizshow" | "naval"
  | "roda" | "milhao" | "eras";
/** tool: ferramenta sem Átomos; own: o jogo controla as próprias rodadas (fora do Runner). */
type GameInfo = { key: GameKey; emoji: string; title: string; area: string; desc: string; tool?: boolean; own?: boolean };
const CLASS_GAMES: GameInfo[] = [
  { key: "eras", emoji: "🗿", title: "Aventura dos Elementos", area: "Aventura 3D", own: true, desc: "Explore com seu herói, colete recursos e avance pelas grandes descobertas da Pré-História à era atômica." },
  { key: "roda", emoji: "🎡", title: "Roda a Roda Escolar", area: "Frases e vocabulário", own: true, desc: "Gire a roleta, escolha letras, compre vogais e descubra frases secretas criadas pelo professor." },
  { key: "milhao", emoji: "💰", title: "Show do Milhão Escolar", area: "Revisão geral", own: true, desc: "Escolha disciplinas, nível e série, use ajudas e suba a escada de prêmios com perguntas do banco." },
  { key: "quizshow", emoji: "🎛️", title: "Quiz Show", area: "Revisão em equipes", own: true, desc: "Seis categorias com perguntas de 100 a 500 pontos. As equipes escolhem o tema e o valor." },
  { key: "verdadeiro", emoji: "⚖️", title: "Verdadeiro ou Falso", area: "Resposta rápida", own: true, desc: "Afirmações de Química com resposta imediata e explicação para fechar a aula." },
  { key: "cabo", emoji: "🪢", title: "Cabo de Guerra Escolar", area: "Competição", own: true, desc: "Duas equipes, uma corda. Cada acerto puxa a fita até alguém vencer a disputa." },
  { key: "conexoes", emoji: "🧠", title: "Memória das Conexões", area: "Conceitos e definições", own: true, desc: "Combine conceito e definição, monte seus pares e ative o modo de explicar em voz alta." },
  { key: "naval", emoji: "🚢", title: "Batalha Naval do Conhecimento", area: "Tabuleiro em equipes", own: true, desc: "Acerte para liberar o tiro, encontre a frota escondida e ganhe bônus ao afundar um navio." },
  { key: "sorteador", emoji: "🎲", title: "Sorteador de Alunos e Grupos", area: "Organização da turma", tool: true, desc: "Sorteie presentes sem repetir no ciclo, marque ausências e forme grupos equilibrados." },
  { key: "stop", emoji: "✋", title: "Stop · Adedonha Química", area: "Vocabulário", desc: "Sorteie a letra e complete elemento, substância, vidraria, processo e cientista antes do tempo acabar." },
  { key: "baloes", emoji: "🎈", title: "Força dos Balões", area: "Vocabulário", desc: "Descubra a palavra da Química com dicas e figuras. Cada letra errada estoura um balão." },
  { key: "quemsou", emoji: "❓", title: "Quem Sou Eu?", area: "Dedução", desc: "Descubra o elemento, a substância ou o cientista com pistas reveladas aos poucos. Menos pistas, mais pontos." },
  { key: "linha", emoji: "📅", title: "Linha do Tempo", area: "História e processos", desc: "Coloque na ordem certa os modelos atômicos, as descobertas e as etapas dos processos químicos." },
  { key: "detetive", emoji: "🕵️", title: "Detetive da Turma", area: "Investigação", desc: "Vença desafios para revelar pistas, elimine suspeitos e descubra a substância misteriosa." },
  { key: "palavra", emoji: "🤫", title: "Palavra Secreta", area: "Comunicação em equipe", own: true, desc: "Explique o conceito sem dizer as palavras proibidas, com cronômetro e pontuação para a turma." },
  { key: "sala", emoji: "🚪", title: "Sala Secreta", area: "Cooperação", own: true, desc: "Respondam juntos aos enigmas: cada acerto abre um cadeado e aproxima a turma da saída." },
  { key: "bingo", emoji: "🔔", title: "Bingo Escolar", area: "Revisão com a turma", tool: true, desc: "Sorteie conceitos e dicas, marque palavras e imprima cartelas diferentes para os alunos." },
  { key: "corrida", emoji: "🏁", title: "Corrida das Equipes", area: "Revisão em equipes", own: true, desc: "As equipes respondem, jogam o dado e avançam pelo tabuleiro. Casas especiais avançam, voltam ou dão outra jogada." },
  { key: "atividades", emoji: "🔎", title: "Caça-Palavras e Cruzadinha", area: "Atividades para imprimir", tool: true, desc: "Digite as palavras da aula e gere caça-palavras e cruzadinha para projetar ou imprimir, com gabarito." },
  { key: "kids", emoji: "🧸", title: "Kit Química Kids", area: "Educação Infantil", desc: "Memória visual, letra inicial, contagem de átomos e leitura com figuras e apoio de voz." },
  { key: "placar", emoji: "⏱️", title: "Placar da Turma", area: "Ferramentas do professor", desc: "Placar de equipes, cronômetro, dado, moeda e semáforo de barulho para usar em sala.", tool: true },
];
const GAMES: GameInfo[] = [
  { key: "moleculas", emoji: "🧩", title: "Montagem de Moléculas", area: "Orgânica e Geral", desc: "Ligue átomos C, H, O, N, Cl com ligações simples, duplas ou triplas, como o benzeno." },
  { key: "biologicas", emoji: "🧬", title: "Moléculas Biológicas", area: "Bioquímica", desc: "Monte glicose, aminoácido e ureia como um quebra-cabeça." },
  { key: "caca", emoji: "🗺️", title: "Caça aos Elementos", area: "Inorgânica", desc: "Ache metais, gases nobres e halogênios no mapa." },
  { key: "planeta", emoji: "🌍", title: "Salve o Planeta", area: "Ambiental", desc: "Escolha os processos menos poluentes." },
  { key: "escape", emoji: "🔐", title: "Escape Room de Laboratório", area: "Avançado", desc: "Resolva pistas químicas para escapar." },
  { key: "pilhas", emoji: "🔋", title: "Monte a Pilha", area: "Eletroquímica", desc: "Escolha o par de metais que gera mais energia." },
  { key: "temperatura", emoji: "🌡️", title: "Equilibre as Temperaturas", area: "Físico-química", desc: "Calcule a temperatura final da mistura de águas." },
];

async function payout(right: number, wrong: number) {
  const coins = coinsFor(right, wrong);
  const { data } = await supabase.auth.getSession();
  if (data.session && coins > 0) await addCoins(data.session.user.id, coins);
  toast.success(`+${coins}⚛ · ${right} acertos, ${wrong} erros`);
}

const ALL_GAMES = [...CLASS_GAMES, ...GAMES];

function GameCard({ g, onClick }: { g: GameInfo; onClick: () => void }) {
  return (
    <Card role="button" tabIndex={0} aria-label={g.title} className="p-4 cursor-pointer hover:bg-muted transition"
      onClick={onClick} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}>
      <div className="text-3xl">{g.emoji}</div>
      <h2 className="font-bold text-foreground">{g.title}</h2>
      <p className="text-xs text-primary">{g.area}</p>
      <p className="text-sm text-muted-foreground">{g.desc}</p>
    </Card>
  );
}

export default function Minijogos() {
  const [params] = useSearchParams();
  const game = params.get("jogo");
  const race = params.get("disputa");
  const gameKey = `minijogos:${game}${race ? `:disputa:${race}` : ""}`;
  return game ? <GameCheckpoint key={gameKey} gameKey={gameKey}><MinijogosContent /></GameCheckpoint> : <MinijogosContent />;
}

function MinijogosContent() {
  const [params, setParams] = useSearchParams();
  const info = ALL_GAMES.find((g) => g.key === params.get("jogo"));
  const game = info?.key ?? null;
  const [count, setCount] = useGameState<number | null>("setup.count", null);
  const [match, setMatch] = useGameState("setup.match", 0);
  const [detectiveCases, setDetectiveCases] = useGameState<DetectiveCase[]>("setup.detectiveCases", DETECTIVE_CASES);
  const setGame = (key: GameKey | null) => setParams((p) => { const n = new URLSearchParams(p); key ? n.set("jogo", key) : n.delete("jogo"); return n; });

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">🎮 {info ? `${info.emoji} ${info.title}` : "Minijogos de Química"}</h1>
          {game ? <Button variant="outline" onClick={() => setGame(null)}>← Minijogos</Button>
            : <Link to="/" className="text-sm text-muted-foreground underline">Voltar</Link>}
        </div>
        {!params.get("disputa") && <Button asChild variant="outline"><Link to="/multiplayer">🏁 Multiplayer da equipe</Link></Button>}
        {!game && (
          <>
            <p className="text-muted-foreground">Cada acerto vale 4⚛ e cada erro 1⚛. Quer misturar reagentes? Vá ao <Link className="underline" to="/laboratorio">Laboratório Virtual</Link>.</p>
            <h2 className="text-xl font-bold text-foreground">🏫 Jogos de sala de aula</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {CLASS_GAMES.map((g) => <GameCard key={g.key} g={g} onClick={() => setGame(g.key)} />)}
            </div>
            <h2 className="text-xl font-bold text-foreground">🧪 Desafios de Química</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {GAMES.map((g) => <GameCard key={g.key} g={g} onClick={() => setGame(g.key)} />)}
            </div>
          </>
        )}
        {game === "placar" && <ClassroomTools />}
        {game === "atividades" && <PuzzleMaker />}
        {game === "bingo" && <SchoolBingo />}
        {game === "sorteador" && <StudentGroups />}
        {game === "conexoes" && <ConnectionMemory onFinish={payout} />}
        {game === "verdadeiro" && <TrueFalseGame onFinish={payout} />}
        {game === "cabo" && <TugOfWar onFinish={payout} />}
        {game === "quizshow" && <QuizShow onFinish={payout} />}
        {game === "naval" && <KnowledgeNaval onFinish={payout} />}
        {game === "roda" && <WheelGame onFinish={payout} />}
        {game === "milhao" && <MillionShow onFinish={payout} />}
        {game === "eras" && <ErasAdventure onFinish={() => toast.success("Jornada concluída! Os Átomos das eras já estão na carteira.")} />}
        {game === "palavra" && <SecretWordGame onFinish={payout} />}
        {game === "sala" && <SecretRoom onFinish={payout} />}
        {game === "corrida" && <TeamRace onFinish={payout} />}
        {game === "detetive" && !count && <DetectiveCases onChange={setDetectiveCases} />}
        {game && !info?.tool && !info?.own && !count && (
          <Card className="p-6 space-y-4 text-center">
            <h2 className="text-xl font-bold text-foreground">{info?.emoji} {info?.title}</h2>
            <div className="flex justify-center gap-3">
              <Button size="lg" disabled={game === "detetive" && detectiveCases.length === 0} onClick={() => { setMatch(Date.now()); setCount(1); }}>Começar</Button>
            </div>
          </Card>
        )}
        {game && count && <GameScope id={match}><Runner key={game + match} game={game} count={count} detectiveCases={detectiveCases} onExit={() => setCount(null)} /></GameScope>}
      </div>
    </div>
  );
}

type Q = { prompt: string; render: (answer: (ok: boolean, why?: string) => void) => JSX.Element };

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function buildQuestions(game: GameKey, n: number, detectiveCases: DetectiveCase[], seed: number): Q[] {
  const random = seededRandom(seed);
  const shuffle = <T,>(items: T[]) => shuffleWith(items, random);
  const rounds = <T,>(items: T[], count: number): T[] => {
    if (!items.length) return [];
    const out: T[] = [];
    while (out.length < count) out.push(...shuffle(items));
    return out.slice(0, count);
  };
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  if (game === "stop") {
    return rounds(stopLetters(), n).map((l) => ({ prompt: `Letra ${l}: complete as categorias`, render: (ans) => <StopRound letter={l} onDone={ans} /> }));
  }
  if (game === "baloes") {
    return rounds(HANG_WORDS, n).map((w) => ({ prompt: "Descubra a palavra antes de estourar todos os balões", render: (ans) => <BalloonHangman item={w} onDone={ans} /> }));
  }
  if (game === "quemsou") {
    return rounds(WHO_ITEMS, n).map((w) => ({ prompt: "Quem sou eu?", render: (ans) => <WhoAmI item={w} onDone={ans} /> }));
  }
  if (game === "linha") {
    return rounds(TIMELINES, n).map((t) => {
      const events = pickTimeline(t, 5, random);
      return { prompt: `📅 ${t.title}`, render: (ans) => <TimelineOrder title={t.title} events={events} onDone={ans} /> };
    });
  }
  if (game === "detetive") {
    return rounds(detectiveCases, n).map((c) => ({ prompt: `🕵️ Caso: ${c.title}`, render: (ans) => <Detective data={c} onDone={ans} /> }));
  }
  if (game === "kids") {
    return Array.from({ length: n }, (_, i) => {
      const kind = i % 4;
      if (kind === 0) {
        const pairs = shuffle(KID_PICTURES).slice(0, 3);
        return { prompt: "🧠 Memória visual", render: (ans) => <KidMemory pairs={pairs} onDone={ans} /> };
      }
      if (kind === 1) {
        const item = pick(KID_PICTURES);
        return { prompt: "🔤 Letra inicial", render: (ans) => <KidInitial item={item} onDone={ans} /> };
      }
      if (kind === 2) {
        const molecule = pick(KID_MOLECULES);
        const symbol = pick(Object.keys(molecule.atoms));
        return { prompt: "🔢 Contagem de átomos", render: (ans) => <KidCount molecule={molecule} symbol={symbol} onDone={ans} /> };
      }
      const item = pick(KID_PICTURES);
      return { prompt: "📖 Leitura com imagens", render: (ans) => <KidRead item={item} onDone={ans} /> };
    });
  }
  if (game === "moleculas" || game === "biologicas") {
    const pool = MOLECULES.filter((m) => (game === "biologicas" ? m.level === 3 : m.level < 3 || m.name === "Ácido acético"));
    return rounds(pool, n).map((m) => ({ prompt: `Monte: ${m.name}`, render: (ans) => <MoleculeStructureBuilder target={m.atoms} onDone={(ok, why) => ans(ok, `${m.name} = ${m.formula}${why ? ` — ${why}` : ""}`)} /> }));
  }
  if (game === "caca") {
    const targets: ("metal" | "gás nobre" | "halogênio")[] = ["metal", "gás nobre", "halogênio"];
    return Array.from({ length: n }, (_, i) => {
      const fam = targets[i % 3];
      return { prompt: `Encontre um ${fam} escondido no mapa`, render: (ans) => <Hunt family={fam} onDone={ans} /> };
    });
  }
  if (game === "planeta") {
    return rounds(PLANET, n).map((s) => ({
      prompt: `${s.area}: ${s.title}`,
      render: (ans) => (
        <div className="grid gap-2">{shuffle(s.choices).map((c) => <Button key={c.text} variant="outline" className="h-auto whitespace-normal" onClick={() => ans(c.good, c.why)}>{c.text}</Button>)}</div>
      ),
    }));
  }
  if (game === "escape") {
    return rounds(ESCAPE, n).map((p, i) => ({ prompt: `🔒 Porta ${i + 1}: ${p.clue}`, render: (ans) => <TextAnswer onSubmit={(v) => ans(norm(v) === norm(p.answer), `Resposta: ${p.answer}`)} /> }));
  }
  if (game === "pilhas") {
    return Array.from({ length: n }, () => {
      const opts = shuffle(CELLS).slice(0, 4);
      const pairs: [typeof opts[0], typeof opts[0]][] = [[opts[0], opts[1]], [opts[2], opts[3]], [opts[0], opts[3]]];
      const best = Math.max(...pairs.map(([a, b]) => cellVoltage(a, b)));
      return {
        prompt: "Qual par de eletrodos gera a maior voltagem?",
        render: (ans) => (
          <div className="grid gap-2">{pairs.map(([a, b]) => {
            const v = cellVoltage(a, b);
            return <Button key={a.metal + b.metal} variant="outline" onClick={() => ans(v === best, `${a.metal}/${b.metal} = ${v} V (maior: ${best} V)`)}>{a.metal} | {b.metal}</Button>;
          })}</div>
        ),
      };
    });
  }
  // temperatura: m1*T1 + m2*T2 = (m1+m2)*Tf
  return Array.from({ length: n }, () => {
    const m1 = [100, 200, 300][Math.floor(random() * 3)], m2 = [100, 200, 300][Math.floor(random() * 3)];
    const t1 = 10 + Math.floor(random() * 3) * 10, t2 = 60 + Math.floor(random() * 3) * 10;
    const tf = Math.round((m1 * t1 + m2 * t2) / (m1 + m2));
    const opts = shuffle([tf, tf + 10, tf - 10, Math.round((t1 + t2) / 2) === tf ? tf + 5 : Math.round((t1 + t2) / 2)]);
    return {
      prompt: `Misturo ${m1} g de água a ${t1} °C com ${m2} g a ${t2} °C. Qual a temperatura final?`,
      render: (ans) => <div className="grid grid-cols-2 gap-2">{[...new Set(opts)].map((o) => <Button key={o} variant="outline" onClick={() => ans(o === tf, `Tf = (${m1}·${t1} + ${m2}·${t2}) / ${m1 + m2} ≈ ${tf} °C`)}>{o} °C</Button>)}</div>,
    };
  });
}

function Runner({ game, count, detectiveCases, onExit }: { game: GameKey; count: number; detectiveCases: DetectiveCase[]; onExit: () => void }) {
  const [seed] = useGameState("runner.seed", () => Math.floor(Math.random() * 4294967296));
  const [i, setI] = useGameState("runner.i", 0);
  const finish = useGameFinish(payout, i);
  const qs = useMemo(() => buildQuestions(game, 1, detectiveCases, (seed + i * 7919) >>> 0), [game, detectiveCases, seed, i]);
  const [right, setRight] = useGameState("runner.right", 0);
  const [wrong, setWrong] = useGameState("runner.wrong", 0);
  const [fb, setFb] = useGameState<{ ok: boolean; why?: string } | null>("runner.feedback", null);
  const [rewardPending, setRewardPending] = useState(false);
  const done = qs.length === 0;

  const answer = (ok: boolean, why?: string) => {
    if (fb) return;
    setFb({ ok, why });
    setRewardPending(true);
    void Promise.resolve(finish(ok ? 1 : 0, ok ? 0 : 1)).finally(() => setRewardPending(false));
    ok ? setRight((r) => r + 1) : setWrong((w) => w + 1);
  };
  const next = () => {
    setFb(null);
    setI(i + 1);
  };

  if (done) return (
    <Card className="p-6 text-center space-y-3">
      <h2 className="text-2xl font-bold text-foreground">🏁 Fim de jogo</h2>
      <p className="text-foreground">✅ {right} acertos · ❌ {wrong} erros · +{coinsFor(right, wrong)}⚛</p>
      <Button onClick={onExit}>Jogar de novo</Button>
    </Card>
  );
  const q = qs[0];
  return (
    <Card className="p-6 space-y-4">
      <p className="text-sm text-muted-foreground">Pergunta {i + 1} · ∞</p>
      <h2 className="text-lg font-bold text-foreground">{q.prompt}</h2>
      <GameScope id={i}><div key={i} className={fb ? "pointer-events-none opacity-70" : ""}>{q.render(answer)}</div></GameScope>
      {fb && (
        <div className="space-y-2">
          <p className={`font-semibold ${fb.ok ? "text-primary" : "text-destructive"}`}>{fb.ok ? "✅ Acertou! +4⚛" : "❌ Errou. +1⚛"}</p>
          {fb.why && <p className="text-sm text-muted-foreground">{fb.why}</p>}
          <Button disabled={rewardPending} onClick={next}>{rewardPending ? "Salvando resposta…" : "Próxima →"}</Button>
        </div>
      )}
    </Card>
  );
}

function Hunt({ family, onDone }: { family: string; onDone: (ok: boolean, why?: string) => void }) {
  const cells = useGameMemo("hunt.cells", () => shuffle(HUNT_ELEMENTS).slice(0, 12), []);
  const [picked, setPicked] = useGameState<(typeof HUNT_ELEMENTS)[0] | null>("hunt.picked", null);
  const [group, setGroup] = useGameState("hunt.group", "");
  const [period, setPeriod] = useGameState("hunt.period", "");
  const target = HUNT_ELEMENTS.find((h) => h.family === family);
  const pool = cells.some((c) => c.family === family) || !target ? cells : [...cells.slice(0, 11), target];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {pool.map((c) => (
          <button key={c.symbol} onClick={() => setPicked(c)}
            className={`h-14 rounded-lg border text-lg font-bold ${picked?.symbol === c.symbol ? "border-primary bg-muted text-foreground" : "border-border bg-card text-foreground"}`}>
            {picked?.symbol === c.symbol ? c.symbol : "❔"}
          </button>
        ))}
      </div>
      {picked && <p className="text-foreground">Você revelou <b>{picked.name} ({picked.symbol})</b>. Bônus: informe grupo e período.</p>}
      <div className="flex gap-2">
        <Input placeholder="Grupo" value={group} onChange={(e) => setGroup(e.target.value)} />
        <Input placeholder="Período" value={period} onChange={(e) => setPeriod(e.target.value)} />
      </div>
      <Button disabled={!picked} onClick={() => {
        if (!picked) return;
        const ok = picked.family === family;
        const bonus = ok && Number(group) === picked.group && Number(period) === picked.period;
        onDone(ok, `${picked.name}: ${picked.family}, grupo ${picked.group}, período ${picked.period}${bonus ? " — grupo e período certos! 🌟" : ""}`);
      }}>Confirmar</Button>
    </div>
  );
}

function TextAnswer({ onSubmit }: { onSubmit: (v: string) => void }) {
  const [v, setV] = useGameState("textAnswer.value", "");
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(v); }}>
      <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="Sua resposta" />
      <Button type="submit">Abrir</Button>
    </form>
  );
}
