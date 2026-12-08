import type { CanvasSlide } from "./SlideCanvas";
import type { ImportedSlideObject } from "@/lib/powerPointImport";

/** Lâmina importada com coordenadas percentuais: o conteúdo aumenta sem perder a proporção original. */
export default function ImportedSlideCanvas({ slide, editable, onChange }: {
  slide: CanvasSlide;
  editable?: boolean;
  onChange?: (patch: Partial<CanvasSlide>) => void;
}) {
  const objects = slide.importedObjects || [];
  const updateText = (id: string, text: string) => {
    const next = objects.map(object => object.id === id ? { ...object, text } : object);
    const texts = next.filter(object => object.kind === "text" && object.text?.trim());
    const title = texts.find(object => object.role === "title") || texts[0];
    onChange?.({
      importedObjects: next,
      title: title?.text?.split("\n")[0] || slide.title,
      lines: texts.filter(object => object.id !== title?.id).flatMap(object => object.text?.split("\n") || []),
    });
  };
  return (
    <div className="w-full">
      {editable && <p className="mb-2 text-sm text-muted-foreground">Cópia do PowerPoint em largura total. Clique em qualquer texto da lâmina para editá-lo sem mudar sua posição.</p>}
      <div
        aria-label={`Lâmina importada: ${slide.title}`}
        className="relative w-full overflow-hidden rounded-xl border border-border shadow-lg"
        style={{
          aspectRatio: `${slide.importedWidth || 12192000} / ${slide.importedHeight || 6858000}`,
          background: slide.importedBackground || "#ffffff",
          containerType: "size",
        }}
      >
        {objects.map(object => <ImportedObject key={object.id} object={object} slide={slide} editable={editable} onTextChange={updateText} />)}
        {!objects.length && <div className="absolute inset-0 grid place-items-center p-8 text-center text-muted-foreground">Esta lâmina não contém objetos legíveis.</div>}
      </div>
    </div>
  );
}

function ImportedObject({ object, slide, editable, onTextChange }: {
  object: ImportedSlideObject;
  slide: CanvasSlide;
  editable?: boolean;
  onTextChange: (id: string, text: string) => void;
}) {
  const style: React.CSSProperties = {
    position: "absolute",
    left: `${object.x}%`, top: `${object.y}%`, width: `${object.w}%`, height: `${object.h}%`,
    transform: object.rotation ? `rotate(${object.rotation}deg)` : undefined,
    transformOrigin: "center",
  };
  if (object.kind === "image") {
    return object.src ? <img src={object.src} alt="" draggable={false} className="select-none" style={{ ...style, objectFit: "contain", objectPosition: "center" }} /> : null;
  }
  if (object.kind === "shape") {
    return <div aria-hidden="true" style={{ ...style, background: object.fill || "transparent", border: object.border ? `1px solid ${object.border}` : undefined, borderRadius: object.radius ? `${object.radius}%` : undefined }} />;
  }
  const width = slide.importedWidth || 12192000;
  return (
    <div
      role={editable ? "textbox" : undefined}
      aria-label={editable ? `Editar texto: ${object.text || "vazio"}` : undefined}
      contentEditable={editable}
      suppressContentEditableWarning
      onBlur={editable ? event => onTextChange(object.id, event.currentTarget.innerText.trim()) : undefined}
      className={editable ? "cursor-text whitespace-pre-wrap outline-none ring-1 ring-transparent hover:ring-violet-400 focus:ring-2 focus:ring-violet-500" : "whitespace-pre-wrap"}
      style={{
        ...style,
        background: object.fill || "transparent",
        color: object.color || "#111111",
        fontFamily: object.font || "Calibri",
        fontSize: `${(object.fontSize || 18) * 1270000 / width}cqw`,
        fontWeight: object.bold ? 700 : 400,
        fontStyle: object.italic ? "italic" : "normal",
        textAlign: object.align || "left",
        lineHeight: 1.15,
        overflow: "hidden",
        padding: "0.35cqw",
      }}
    >{object.text}</div>
  );
}
