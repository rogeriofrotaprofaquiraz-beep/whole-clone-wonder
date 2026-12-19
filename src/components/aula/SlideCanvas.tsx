import DOMPurify from "dompurify";
import { useRef, useState } from "react";
import type { ImportedSlideObject } from "@/lib/powerPointImport";
import ImportedSlideCanvas from "./ImportedSlideCanvas";

export type SlideHeader = { image?: string; show?: boolean; bg?: string; color?: string; align?: "left" | "center" | "right"; subtitle?: string; size?: number; font?: string; bold?: boolean; italic?: boolean; icons?: string[] };
export type SlideObject = { id: string; src: string; x: number; y: number; w: number };
export type SlideTextStyle = { font?: string; size?: number; align?: "left" | "center" | "right" | "justify"; lineHeight?: number; html?: string };
export type ImagePos = { x: number; y: number; w: number };
export type CanvasSlide = {
  title: string; emoji: string; lines: string[]; image?: string; videoUrl?: string; header?: SlideHeader; objects?: SlideObject[];
  textColor?: string; bg?: string; text?: SlideTextStyle; imagePos?: ImagePos | null; imageCaption?: string; textWidth?: number;
  kind?: "conteudo" | "atividade"; activity?: import("@/lib/activities").Activity;
  source?: "powerpoint"; importedBackground?: string; importedWidth?: number; importedHeight?: number; importedObjects?: ImportedSlideObject[];
  sourceItemId?: string; sourceItemKind?: "checklist" | "subtopic"; sourceAutoQuestion?: boolean;
};

export const FONTS = ["Amasis MT Pro Black", "Amasis MT", "Georgia", "Arial", "Calibri", "Verdana", "Times New Roman", "Trebuchet MS", "Comic Sans MS", "Courier New"];
const ICONS = ["⚗️","🧪","⚛️","🔬","🧬","💧","🔥","⚡","🌍","🧲","📘","💡","⭐","✅","❗","🎯","🏆","🧠"];
const iconSrc = (e: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="80" font-size="80" text-anchor="middle">${e}</text></svg>`)}`;
const SIZES = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 60];

/** Slide estilo apresentação: cabeçalho e caixa de texto com fonte, tamanho e formatação; imagem principal móvel, tamanho real, suporte a upload de imagem e tela cheia. */
export default function SlideCanvas({ slide, editable, onChange, selected, onSelect }: {
  slide: CanvasSlide; editable?: boolean; onChange?: (p: Partial<CanvasSlide>) => void;
  selected?: string | null; onSelect?: (id: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const h = { show: true, bg: "#5b21b6", color: "#ffffff", align: "left" as const, size: 28, font: "Amasis MT Pro Black", bold: true, ...(slide.header || {}) };
  const t: SlideTextStyle = { font: "Georgia", size: 18, align: "left", lineHeight: 1.5, ...(slide.text || {}) };
  const objs = slide.objects || [];
  const setObj = (id: string, p: Partial<SlideObject>) => onChange?.({ objects: objs.map(o => (o.id === id ? { ...o, ...p } : o)) });
  const scale = (px: number) => `clamp(${Math.max(9, px * 0.55)}px, ${px / 16}vw, ${px}px)`;

  const startDrag = (e: React.PointerEvent, cur: { x: number; y: number; w: number }, set: (p: Partial<ImagePos>) => void, mode: "move" | "resize", id: string) => {
    if (!editable || !box.current) return;
    e.preventDefault(); e.stopPropagation(); onSelect?.(id);
    const r = box.current.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY, { x: ox, y: oy, w: ow } = cur;
    const mv = (ev: PointerEvent) => {
      const dx = ((ev.clientX - sx) / r.width) * 100, dy = ((ev.clientY - sy) / r.height) * 100;
      if (mode === "move") set({ x: Math.max(0, Math.min(100 - ow, ox + dx)), y: Math.max(0, Math.min(95, oy + dy)) });
      else set({ w: Math.max(5, Math.min(100 - ox, ow + dx)) });
    };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  const ring = editable ? "outline-none focus:ring-2 focus:ring-violet-400 rounded" : "";
  const edit = (k: "title" | "subtitle") => editable ? {
    contentEditable: true, suppressContentEditableWarning: true,
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      const v = e.currentTarget.innerText.trim();
      if (k === "title") onChange?.({ title: v }); else onChange?.({ header: { ...h, subtitle: v } });
    },
  } : {};
  const saveText = () => {
    const el = textRef.current; if (!el) return;
    onChange?.({ lines: el.innerText.split("\n"), text: { ...t, html: DOMPurify.sanitize(el.innerHTML) } });
  };
  const cmd = (c: string, v?: string) => { document.execCommand(c, false, v); saveText(); };
  const setT = (p: Partial<SlideTextStyle>) => onChange?.({ text: { ...t, ...p } });
  const setH = (p: Partial<SlideHeader>) => onChange?.({ header: { ...h, ...p } });

  // Se o aluno vê texto com lacuna (lines alteradas), não usamos o html salvo.
  const useHtml = !!t.html && (editable || slide.lines.join("\n") === (slide.text?.html ? htmlToText(slide.text.html) : ""));

  const pos = slide.imagePos;
  const tall = ratio !== null && ratio < 1.2; // imagem vertical/quadrada
  const imgW = tall ? "34%" : "42%";

  if (slide.source === "powerpoint") return <ImportedSlideCanvas slide={slide} editable={editable} onChange={onChange} />;

  return (
    <div className="space-y-1">
      {editable && (
        <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-slate-50 p-1.5 text-xs text-slate-800" onPointerDown={e => e.stopPropagation()}>
          <span className="font-bold px-1" title="Faixa colorida com o título do slide (a imagem completa do grupo fica acima dela)">Faixa do título:</span>
          <select className="border rounded bg-white px-1 py-0.5" value={h.font} onChange={e => setH({ font: e.target.value })}>{FONTS.map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}</select>
          <select className="border rounded bg-white px-1 py-0.5" value={h.size} onChange={e => setH({ size: Number(e.target.value) })}>{SIZES.concat([44, 52]).sort((a, b) => a - b).map(s => <option key={s}>{s}</option>)}</select>
          <Btn on={h.bold} onClick={() => setH({ bold: !h.bold })}><b>N</b></Btn>
          <Btn on={h.italic} onClick={() => setH({ italic: !h.italic })}><i>I</i></Btn>
          {(["left", "center", "right"] as const).map(a => <Btn key={a} on={h.align === a} onClick={() => setH({ align: a })}>{a === "left" ? "⯇" : a === "center" ? "≡" : "⯈"}</Btn>)}
          <label title="Fundo do cabeçalho" className="flex items-center">🎨<input type="color" value={h.bg} onChange={e => setH({ bg: e.target.value })} className="w-6 h-5" /></label>
          <label title="Cor do título" className="flex items-center"><span className="font-bold underline decoration-2">A</span><input type="color" value={h.color} onChange={e => setH({ color: e.target.value })} className="w-6 h-5" /></label>
          <span className="mx-1 h-5 w-px bg-slate-300" />
          <span className="font-bold px-1">Texto:</span>
          <select className="border rounded bg-white px-1 py-0.5" value={t.font} onChange={e => setT({ font: e.target.value })}>{FONTS.map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}</select>
          <select className="border rounded bg-white px-1 py-0.5" value={t.size} onChange={e => setT({ size: Number(e.target.value) })}>{SIZES.map(s => <option key={s}>{s}</option>)}</select>
          <Btn onClick={() => setT({ size: Math.min(60, (t.size || 18) + 2) })}>A⁺</Btn>
          <Btn onClick={() => setT({ size: Math.max(10, (t.size || 18) - 2) })}>A⁻</Btn>
          <Btn onClick={() => cmd("bold")}><b>N</b></Btn>
          <Btn onClick={() => cmd("italic")}><i>I</i></Btn>
          <Btn onClick={() => cmd("underline")}><u>S</u></Btn>
          <Btn onClick={() => cmd("strikeThrough")}><s>ab</s></Btn>
          <label title="Marca-texto" className="flex items-center">🖍️<input type="color" defaultValue="#fde047" onChange={e => cmd("hiliteColor", e.target.value)} className="w-6 h-5" /></label>
          <label title="Cor da fonte" className="flex items-center"><span className="font-bold text-red-600">A</span><input type="color" defaultValue="#dc2626" onChange={e => cmd("foreColor", e.target.value)} className="w-6 h-5" /></label>
          <Btn onClick={() => cmd("insertUnorderedList")}>• ≡</Btn>
          <Btn onClick={() => cmd("insertOrderedList")}>1.≡</Btn>
          <Btn onClick={() => cmd("removeFormat")}>🧽</Btn>
          {(["left", "center", "right", "justify"] as const).map(a => <Btn key={a} on={t.align === a} onClick={() => setT({ align: a })}>{a === "left" ? "⯇" : a === "center" ? "≡" : a === "right" ? "⯈" : "☰"}</Btn>)}
          <select title="Espaçamento" className="border rounded bg-white px-1 py-0.5" value={t.lineHeight} onChange={e => setT({ lineHeight: Number(e.target.value) })}>{[1, 1.15, 1.5, 2].map(v => <option key={v} value={v}>↕ {v}</option>)}</select>
          <span className="mx-1 h-5 w-px bg-slate-300" />
          <select title="Trocar ou excluir o ícone principal do título" className="border rounded bg-white px-1 py-0.5" value={slide.emoji || ""} onChange={e => onChange?.({ emoji: e.target.value })}>
            <option value="">Ícone principal: nenhum</option>{[...new Set([slide.emoji, ...ICONS, "📌", "🔑", "⚖️", "🧩", "📝"].filter(Boolean))].map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          <select title="Inserir ícone na faixa do título" className="border rounded bg-white px-1 py-0.5" value="" onChange={e => e.target.value && setH({ icons: [...(h.icons || []), e.target.value] })}>
            <option value="">＋ Ícone no título</option>{ICONS.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          <select title="Inserir ícone solto no slide (pode mover, aumentar e excluir)" className="border rounded bg-white px-1 py-0.5" value="" onChange={e => e.target.value && onChange?.({ objects: [...objs, { id: crypto.randomUUID(), src: iconSrc(e.target.value), x: 80, y: 40, w: 10 }] })}>
            <option value="">＋ Ícone no slide</option>{ICONS.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          <Btn onClick={() => onChange?.({ textWidth: slide.textWidth ? undefined : 60 })}>{slide.textWidth ? "↔ Caixa automática" : "↔ Redimensionar caixa"}</Btn>
          {slide.image && (
            <>
              <Btn onClick={() => confirm("Excluir a imagem deste slide?") && onChange?.({ image: undefined, imagePos: null })}>🗑️ Excluir imagem</Btn>
              <span className="mx-1 h-5 w-px bg-slate-300" />
              {pos
                ? <Btn onClick={() => onChange?.({ imagePos: null })}>📐 Ajuste automático da imagem</Btn>
                : <Btn onClick={() => onChange?.({ imagePos: { x: 55, y: 25, w: 40 } })}>✋ Mover imagem livremente</Btn>}
            </>
          )}
        </div>
      )}
      <div ref={box} onPointerDown={() => onSelect?.(null)}
        className="relative w-full overflow-hidden rounded-xl border border-slate-300 shadow flex flex-col"
        style={{ background: slide.bg || "#ffffff", color: slide.textColor || "#0f172a", aspectRatio: "16 / 9" }}>
        {h.show && h.image && <img src={h.image} alt="Cabeçalho do grupo" draggable={false} className="block w-full h-auto object-contain shrink-0" />}
        {h.show && (
          <div className="px-[4%] py-[2.5%] shrink-0" style={{ background: h.bg, color: h.color, textAlign: h.align, fontFamily: h.font }}>
            <div style={{ fontSize: scale(h.size), fontWeight: h.bold ? 900 : 500, fontStyle: h.italic ? "italic" : undefined }} className="leading-tight">
              {slide.emoji && (
                <span className="relative inline-block mr-1">{slide.emoji}
                  {editable && <button type="button" title="Excluir ícone" onMouseDown={e => e.preventDefault()} onClick={() => onChange?.({ emoji: "" })}
                    className="absolute -top-2 -right-2 bg-white text-slate-700 border rounded-full w-4 h-4 text-[9px] leading-none">✕</button>}
                </span>
              )}
              {(h.icons || []).map((ic, n) => (
                <span key={n} className="relative inline-block mr-1">{ic}
                  {editable && <button type="button" title="Excluir ícone" onMouseDown={e => e.preventDefault()} onClick={() => setH({ icons: (h.icons || []).filter((_, j) => j !== n) })}
                    className="absolute -top-2 -right-2 bg-white text-slate-700 border rounded-full w-4 h-4 text-[9px] leading-none">✕</button>}
                </span>
              ))}<span {...edit("title")} className={ring}>{slide.title}</span>
            </div>
            {(h.subtitle || editable) && <div {...edit("subtitle")} className={`opacity-90 min-h-[1em] ${ring}`} style={{ fontSize: scale(Math.max(12, h.size * 0.5)) }} data-placeholder="Subtítulo">{h.subtitle}</div>}
          </div>
        )}
        <div className={`px-[4%] py-[3%] flex gap-[3%] flex-row items-start flex-1 min-h-0 overflow-auto`}>
          <div className={`relative ${slide.textWidth ? "shrink-0" : "flex-1"} min-w-0`} style={slide.textWidth ? { width: `${slide.textWidth}%` } : undefined}>
          <div ref={textRef}
            {...(editable ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: saveText } : {})}
            onPointerDown={e => e.stopPropagation()}
            className={`w-full whitespace-pre-line ${editable ? "outline-none ring-1 ring-dashed ring-slate-300 focus:ring-2 focus:ring-violet-400 rounded p-1" : ""}`}
            style={{ fontFamily: t.font, fontSize: scale(t.size || 18), textAlign: t.align, lineHeight: t.lineHeight }}
            {...(useHtml ? { dangerouslySetInnerHTML: { __html: DOMPurify.sanitize(t.html!) } } : { children: slide.lines.join("\n") })}
          />
          {editable && slide.textWidth && (
            <span title="Arraste para mudar a largura da caixa de texto"
              onPointerDown={e => {
                e.preventDefault(); e.stopPropagation();
                const r = box.current!.getBoundingClientRect(); const sx = e.clientX; const ow = slide.textWidth!;
                const mv = (ev: PointerEvent) => onChange?.({ textWidth: Math.round(Math.max(20, Math.min(92, ow + ((ev.clientX - sx) / r.width) * 100))) });
                const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
                window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
              }}
              className="absolute top-1/2 -right-2 -translate-y-1/2 w-3 h-8 bg-violet-600 rounded cursor-ew-resize" />
          )}
          </div>
          {slide.image && !pos && (
            <figure className="shrink-0 m-0 h-full flex flex-col" style={{ width: imgW }}>
              <img src={slide.image} alt={slide.imageCaption || slide.title} draggable={false}
                onLoad={e => setRatio(e.currentTarget.naturalWidth / Math.max(1, e.currentTarget.naturalHeight))}
                className="w-full min-h-0 flex-1 object-contain rounded-lg" />
              {(slide.imageCaption || editable) && (
                <figcaption {...(editable ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onChange?.({ imageCaption: e.currentTarget.innerText.trim() }) } : {})}
                  className={`mt-1 text-center italic opacity-80 min-h-[1em] ${ring}`} style={{ fontSize: scale(12) }}>
                  {slide.imageCaption || (editable ? "" : "")}
                </figcaption>
              )}
            </figure>
          )}
        </div>
        {slide.videoUrl && (
          <div className="px-[4%] pb-[3%] shrink-0">
            <div className="aspect-video w-full overflow-hidden rounded-lg">
              <iframe src={embedVideo(slide.videoUrl)} title={`Vídeo: ${slide.title}`} className="h-full w-full" allowFullScreen />
            </div>
          </div>
        )}
        {slide.image && pos && (
          <div onPointerDown={e => startDrag(e, pos, p => onChange?.({ imagePos: { ...pos, ...p } }), "move", "__main")}
            className={`absolute ${editable ? "cursor-move" : ""} ${selected === "__main" ? "ring-2 ring-violet-500" : ""}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${pos.w}%` }}>
            <img src={slide.image} alt={slide.title} draggable={false} className="w-full h-auto rounded-lg" />
            {editable && selected === "__main" && <span onPointerDown={e => startDrag(e, pos, p => onChange?.({ imagePos: { ...pos, ...p } }), "resize", "__main")} className="absolute -right-1.5 -bottom-1.5 w-3 h-3 bg-violet-600 rounded-sm cursor-se-resize" />}
          </div>
        )}
        {objs.map(o => (
          <div key={o.id} onPointerDown={e => startDrag(e, o, p => setObj(o.id, p), "move", o.id)}
            className={`absolute ${editable ? "cursor-move" : ""} ${selected === o.id ? "ring-2 ring-violet-500" : ""}`}
            style={{ left: `${o.x}%`, top: `${o.y}%`, width: `${o.w}%` }}>
            <img src={o.src} alt="" draggable={false} className="w-full h-auto rounded" />
            {editable && selected === o.id && (
              <>
                <span onPointerDown={e => startDrag(e, o, p => setObj(o.id, p), "resize", o.id)} className="absolute -right-1.5 -bottom-1.5 w-3 h-3 bg-violet-600 rounded-sm cursor-se-resize" />
                <button type="button" onPointerDown={e => e.stopPropagation()} onClick={() => onChange?.({ objects: objs.filter(x => x.id !== o.id) })}
                  className="absolute -top-3 -right-3 bg-white border rounded-full w-6 h-6 text-xs shadow">✕</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function embedVideo(url: string) {
  const match = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

function htmlToText(html: string) {
  if (typeof document === "undefined") return "";
  const d = document.createElement("div"); d.style.whiteSpace = "pre-line"; d.innerHTML = DOMPurify.sanitize(html);
  document.body.appendChild(d); const v = d.innerText; d.remove(); return v;
}

function Btn({ on, onClick, children }: { on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onMouseDown={e => e.preventDefault()} onClick={onClick}
    className={`min-w-[26px] h-6 px-1.5 rounded border ${on ? "bg-violet-100 border-violet-400" : "bg-white border-slate-300 hover:bg-slate-100"}`}>{children}</button>;
}
