import { deckRevision } from "@/lib/lessonQuestionBank";
import { flattenTree, subtopicLabel } from "./subtopicTree";
import SlideCanvas, { type CanvasSlide } from "./SlideCanvas";
import { groupSlides } from "@/lib/slideGroups";
import { deckPercent, saveDeckScore, logDeckScore } from "@/lib/deckScore";
import { useMemo, useState, useEffect, useRef } from "react";
import { ActivityPlayer } from "./ActivityBuilder";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Lock, Star, Trophy } from "lucide-react";

type Slide = CanvasSlide;

const STOP = new Set(["porque","quando","também","através","sobre","entre","outros","outras","assim","sendo","podem","sempre","muito","maior","menor","dessa","desse","nesta","neste","cada","qual","quais","mesmo","forma","ainda","depois","antes","apenas","pelos","pelas","essas","esses","todos","todas"]);
const clean = (w: string) => w.replace(/[^\p{L}\p{N}-]/gu, "");

function pickWord(text: string): string | null {
  const words = text.split(/\s+/).map(clean).filter((w) => w.length >= 6 && !STOP.has(w.toLowerCase()) && !/^\d/.test(w));
  if (!words.length) return null;
  return words.sort((a, b) => b.length - a.length)[0];
}

const MIN_SECONDS = 6;

export function buildSlides(c: any, subtopics: any[] = [], heroImg?: string): Slide[] {
  const s: Slide[] = [];
  const arr = (v: any) => (Array.isArray(v) ? v.filter(Boolean).map(String) : []);
  if (c.simple) s.push({ title: "Ideia principal", emoji: "💡", lines: [c.simple], image: heroImg });
  if (c.formal) s.push({ title: "Definição formal", emoji: "📘", lines: [c.formal] });
  if (arr(c.key).length) s.push({ title: "Conceitos-chave", emoji: "🔑", lines: arr(c.key) });
  if (arr(c.principles).length) s.push({ title: "Princípios", emoji: "⚖️", lines: arr(c.principles) });
  if (arr(c.examples).length) s.push({ title: "Exemplos", emoji: "🧪", lines: arr(c.examples) });
  if (arr(c.daily_life).length) s.push({ title: "No dia a dia", emoji: "🏠", lines: arr(c.daily_life) });
  if (arr(c.pitfalls).length) s.push({ title: "Cuidado com os erros", emoji: "⚠️", lines: arr(c.pitfalls) });
  if (arr(c.curiosities).length) s.push({ title: "Curiosidades", emoji: "✨", lines: arr(c.curiosities) });
  for (const { node: st, number } of flattenTree(subtopics || [])) {
    const body = st?.content || (st as any)?.text;
    if (st?.title && body) s.push({ title: subtopicLabel(number, st.title), emoji: "🌿", lines: [body], image: st.image_url || undefined });
  }
  return s;
}

export default function TopicSlideDeck({ slug, slides, onFinish, reviewMode = false }: { slug: string; slides: Slide[]; onFinish: () => void; reviewMode?: boolean }) {
  const storeKey = `deck-progress:${slug}`;
  const revision = deckRevision(slides);
  const [i, setI] = useState(0);
  const [done, setDone] = useState<Record<number, number>>(() => {
    try { return localStorage.getItem(`${storeKey}:revision`) === revision ? JSON.parse(localStorage.getItem(storeKey) || "{}") : {}; } catch { return {}; }
  });
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    try { return localStorage.getItem(`${storeKey}:answers:revision`) === revision ? JSON.parse(localStorage.getItem(`${storeKey}:answers`) || "{}") : {}; } catch { return {}; }
  });
  const [seconds, setSeconds] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);


  const previousDeck = useRef(`${storeKey}:${revision}`);
  useEffect(() => {
    const current = `${storeKey}:${revision}`;
    if (previousDeck.current === current) return;
    previousDeck.current = current;
    setDone({}); setAnswers({}); setI(0);
  }, [revision, storeKey]);
  useEffect(() => { localStorage.setItem(storeKey, JSON.stringify(done)); localStorage.setItem(`${storeKey}:revision`, revision); }, [done, storeKey, revision]);
  useEffect(() => { localStorage.setItem(`${storeKey}:answers`, JSON.stringify(answers)); localStorage.setItem(`${storeKey}:answers:revision`, revision); }, [answers, storeKey, revision]);
  useEffect(() => { setSeconds(0); setPicked(answers[i] ?? null); }, [i, answers]);
  useEffect(() => {
    if (reviewMode) return;
    const t = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [i, reviewMode]);

  const allWords = useMemo(() => slides.flatMap((sl) => sl.lines.join(" ").split(/\s+/).map(clean)).filter((w) => w.length >= 6 && !STOP.has(w.toLowerCase())), [slides]);

  // Pergunta de compreensão: qual frase está correta segundo o texto do slide (sem lacuna).
  const challenge = useMemo(() => {
    const sl = slides[i];
    if (!sl || sl.kind === "atividade") return null;
    const sentences = sl.lines.join(" ").split(/(?<=[.!?;])\s+/).map((x) => x.trim()).filter((x) => x.length > 25 && pickWord(x));
    if (!sentences.length) return null;
    const seed = parseInt(revision, 36) + i;
    const correct = sentences[seed % sentences.length];
    const key = pickWord(correct);
    if (!key) return null;
    const pool = Array.from(new Set(allWords.filter((w) => w.toLowerCase() !== key.toLowerCase() && !correct.toLowerCase().includes(w.toLowerCase()))));
    const wrong: string[] = [];
    while (wrong.length < 2 && pool.length) {
      const w = pool.splice(seed % pool.length, 1)[0];
      wrong.push(correct.replace(key, w));
    }
    if (!wrong.length) return null;
    const opts = [...wrong]; opts.splice(seed % (wrong.length + 1), 0, correct);
    return { answer: correct, opts };
  }, [i, slides, allWords, revision]);
  const groups = useMemo(() => groupSlides(slides), [slides]);

  if (!slides.length) return null;
  const sl = slides[i];
  const solved = done[i] !== undefined;
  const readEnough = reviewMode || seconds >= MIN_SECONDS || solved;
  const stars = Object.values(done).reduce((a, b) => a + b, 0);
  const isLast = i === slides.length - 1;

  const answer = (o: string) => {
    if (reviewMode || !challenge || solved || picked !== null) return;
    setPicked(o);
    setAnswers(current => ({ ...current, [i]: o }));
    setDone((d) => ({ ...d, [i]: o === challenge.answer ? 3 : 0 }));
  };

  const isAct = slides[i]?.kind === "atividade";
  const canNext = reviewMode || solved || (!isAct && !challenge && readEnough);
  const next = () => {
    if (!canNext) return;
    if (reviewMode) { if (!isLast) setI(i + 1); else onFinish(); return; }
    const final = !challenge && !solved ? { ...done, [i]: 3 } : done;
    if (!challenge && !solved) setDone(final);
    if (!isLast) { setI(i + 1); return; }
    const pct = deckPercent(Object.values(final).reduce((a, b) => a + b, 0), slides.length);
    saveDeckScore(slug, pct);
    logDeckScore(slug, pct).catch(() => {});
    onFinish();
  };

  const renderLine = (l: string, _idx: number) => l;
  const group = groups.find((g) => g.idx.includes(i));

  return (
    <div className="rounded-2xl overflow-hidden bg-white shadow-2xl mb-6 w-full">
      {reviewMode && <div role="status" className="px-5 py-3 bg-violet-700 text-white font-bold">Modo de revisão · respostas bloqueadas · a nota não será alterada</div>}
      <div className="flex items-center justify-between px-5 py-3 bg-slate-100 text-slate-700 text-sm">
        <span className="font-semibold">{group && group.label !== "Geral" ? `📦 ${group.label} · ` : ""}Slide {group ? group.idx.indexOf(i) + 1 : i + 1} de {group ? group.idx.length : slides.length}</span>
        <span className="flex items-center gap-1 font-bold text-amber-600"><Star size={16} className="fill-amber-400 text-amber-400" /> {stars} estrelas</span>
      </div>
      <div className="h-2 bg-slate-200">
        <div className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all" style={{ width: `${(Object.keys(done).length / slides.length) * 100}%` }} />
      </div>

      <div className="p-6 md:p-10 min-h-[360px] text-slate-900">
        {isAct ? <>{sl.header?.image && sl.header.show !== false && <img src={sl.header.image} alt="Cabeçalho do módulo" className="block w-full h-auto object-contain mb-4"/>}<div className="text-3xl mb-1">{sl.emoji}</div><h2 className="text-2xl font-black mb-4">{sl.title}</h2>
          {solved && !reviewMode ? <p className="text-emerald-700 font-bold">✅ Atividade feita — +{done[i]} ⭐</p> : <ActivityPlayer key={i} reviewMode={reviewMode} progressKey={`${storeKey}:attempts:${revision}:${i}`} activity={sl.activity || { questions: [] }} onDone={st => { if (!reviewMode) setDone(d => ({ ...d, [i]: st })); }} />}</> :
        (sl.source === "powerpoint" || sl.importedObjects?.length || sl.header || sl.objects?.length || sl.bg || sl.text || sl.imagePos) ? <div className="mb-4"><SlideCanvas slide={sl} /></div> : <>
        <div className="text-4xl mb-2">{sl.emoji}</div>
        <h2 className="text-2xl md:text-3xl font-black mb-4">{sl.title}</h2>
        {sl.image && <img src={sl.image} alt={sl.title} className="block w-full h-auto max-h-[32rem] object-contain rounded-xl mb-4" />}
        {sl.lines.length === 1
          ? <p className="text-lg leading-relaxed whitespace-pre-line">{renderLine(sl.lines[0], 0)}</p>
          : <ul className="space-y-2 text-lg">{sl.lines.map((l, k) => <li key={k} className="flex gap-2"><span className="text-violet-600">•</span><span>{renderLine(l, k)}</span></li>)}</ul>}
        </>}

        {challenge && (
          <div className="mt-6 p-4 rounded-xl bg-violet-50 border border-violet-200">
            {!readEnough ? (
              <p className="text-violet-800 font-medium">📖 Leia com atenção... o desafio libera em {MIN_SECONDS - seconds}s</p>
            ) : (
              <>
                <p className="text-violet-900 font-semibold mb-3">🎯 Segundo o texto deste slide, qual afirmação está correta?</p>
                <div className="flex flex-col gap-2">
                  {challenge.opts.map((o) => (
                    <Button key={o} variant="outline" disabled={solved || reviewMode} onClick={() => answer(o)} style={{ whiteSpace: "normal", height: "auto", textAlign: "left", justifyContent: "flex-start" }}
                      className={solved && o === challenge.answer ? "border-quiz-correct bg-quiz-correct/10 text-foreground disabled:opacity-100" : picked === o ? "border-destructive text-destructive disabled:opacity-100" : ""}>
                      {o}
                    </Button>
                  ))}
                </div>
                {solved && <div role="status" className="mt-3 space-y-2 text-foreground">
                  <p className={done[i] > 0 ? "font-semibold text-quiz-correct" : "font-semibold text-destructive"}>{done[i] > 0 ? "Correto!" : "Resposta incorreta."}</p>
                  <p><strong>Resposta correta:</strong> {challenge.answer}</p>
                  <p><strong>Explicação:</strong> Esta afirmação está no texto do slide e mantém seu significado original. As outras opções alteram um dos conceitos apresentados.</p>
                </div>}
              </>
            )}
          </div>
        )}
        {!isAct && !challenge && !readEnough && <p className="mt-6 text-violet-800">📖 Leia com atenção... ({MIN_SECONDS - seconds}s)</p>}
      </div>

      <div className="flex items-center justify-between px-5 py-4 bg-slate-50 border-t">
        <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={18} /> Voltar</Button>
        <Button onClick={next} disabled={!canNext} className="bg-violet-700 hover:bg-violet-800">
          {!canNext && <Lock size={16} className="mr-1" />}
          {isLast ? (reviewMode ? "Fechar revisão" : <><Trophy size={16} className="mr-1" /> Concluir</>) : <>Avançar <ChevronRight size={18} /></>}
        </Button>
      </div>
    </div>
  );
}
