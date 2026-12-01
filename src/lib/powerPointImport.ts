import JSZip from "jszip";

export type ImportedSlideObject = {
  id: string;
  kind: "text" | "image" | "shape";
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  role?: "title" | "body";
  font?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right" | "justify";
  fill?: string;
  border?: string;
  radius?: number;
  rotation?: number;
  src?: string;
  blob?: Blob;
  imageName?: string;
};

export type ImportedPowerPointSlide = {
  title: string;
  lines: string[];
  image?: Blob;
  imageName?: string;
  background?: string;
  width?: number;
  height?: number;
  objects?: ImportedSlideObject[];
};

const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", emf: "image/emf", wmf: "image/wmf" };
const DEFAULT_WIDTH = 12192000;
const DEFAULT_HEIGHT = 6858000;

function xml(source: string) {
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("A apresentação contém um XML inválido.");
  return doc;
}

function elements(root: Document | Element, localName: string): Element[] {
  return Array.from(root.getElementsByTagNameNS("*", localName));
}

function children(root: Element | undefined, localName: string): Element[] {
  return root ? Array.from(root.children).filter(el => el.localName === localName) : [];
}

function first(root: Document | Element | undefined, localName: string): Element | undefined {
  return root ? elements(root, localName)[0] : undefined;
}

function attr(el: Element, namespace: string, name: string) {
  return el.getAttributeNS(namespace, name) || el.getAttribute(`r:${name}`) || el.getAttribute(name) || "";
}

function normalizePath(path: string) {
  const parts: string[] = [];
  path.replace(/\\/g, "/").split("/").forEach(part => {
    if (!part || part === ".") return;
    if (part === "..") parts.pop(); else parts.push(part);
  });
  return parts.join("/");
}

function resolveTarget(baseFile: string, target: string) {
  if (target.startsWith("/")) return normalizePath(target.slice(1));
  const base = baseFile.split("/").slice(0, -1).join("/");
  return normalizePath(`${base}/${target}`);
}

async function relationships(zip: JSZip, path: string) {
  const file = zip.file(path);
  if (!file) return new Map<string, string>();
  const doc = xml(await file.async("text"));
  const map = new Map<string, string>();
  elements(doc, "Relationship").forEach(rel => {
    if (rel.namespaceURI && rel.namespaceURI !== PKG_REL_NS) return;
    map.set(rel.getAttribute("Id") || "", rel.getAttribute("Target") || "");
  });
  return map;
}

async function orderedSlidePaths(zip: JSZip) {
  const presentationPath = "ppt/presentation.xml";
  const presentation = zip.file(presentationPath);
  if (!presentation) throw new Error("Este arquivo não é uma apresentação PPTX válida.");
  const rels = await relationships(zip, "ppt/_rels/presentation.xml.rels");
  const doc = xml(await presentation.async("text"));
  const paths = elements(doc, "sldId").map(el => {
    const target = rels.get(attr(el, REL_NS, "id"));
    return target ? resolveTarget(presentationPath, target) : "";
  }).filter(path => !!zip.file(path));
  if (paths.length) return paths;
  return Object.keys(zip.files).filter(path => /^ppt\/slides\/slide\d+\.xml$/.test(path)).sort((a, b) => {
    const na = Number(a.match(/slide(\d+)/)?.[1] || 0), nb = Number(b.match(/slide(\d+)/)?.[1] || 0);
    return na - nb;
  });
}

function slideText(doc: Document, index: number) {
  const shapes = elements(doc, "sp").map(sp => {
    const placeholder = elements(sp, "ph")[0];
    const type = placeholder?.getAttribute("type") || "";
    const paragraphs = elements(sp, "p").map(p => elements(p, "t").map(t => t.textContent || "").join("").trim()).filter(Boolean);
    return { paragraphs, title: type === "title" || type === "ctrTitle" };
  }).filter(shape => shape.paragraphs.length);
  const titleShape = shapes.find(shape => shape.title) || shapes[0];
  const title = titleShape?.paragraphs[0] || `Slide ${index + 1}`;
  let titleRemoved = false;
  const lines = shapes.flatMap(shape => shape.paragraphs).filter(text => {
    if (!titleRemoved && text === title) { titleRemoved = true; return false; }
    return true;
  });
  return { title, lines: lines.length ? lines : [""] };
}

function colorFrom(root: Element | undefined, theme: Record<string, string>): string | undefined {
  if (!root) return undefined;
  const rgb = first(root, "srgbClr")?.getAttribute("val");
  if (rgb && /^[0-9a-f]{6}$/i.test(rgb)) return `#${rgb}`;
  const scheme = first(root, "schemeClr")?.getAttribute("val") || "";
  const aliases: Record<string, string> = { tx1: "dk1", tx2: "dk2", bg1: "lt1", bg2: "lt2" };
  return theme[scheme] || theme[aliases[scheme]] || undefined;
}

async function themeColors(zip: JSZip) {
  const file = zip.file("ppt/theme/theme1.xml");
  if (!file) return {} as Record<string, string>;
  const doc = xml(await file.async("text"));
  const scheme = elements(doc, "clrScheme")[0];
  const colors: Record<string, string> = {};
  if (!scheme) return colors;
  Array.from(scheme.children).forEach(entry => {
    const value = first(entry, "srgbClr")?.getAttribute("val") || first(entry, "sysClr")?.getAttribute("lastClr");
    if (value) colors[entry.localName] = `#${value}`;
  });
  return colors;
}

function boxOf(el: Element, width: number, height: number, role: "title" | "body") {
  const transform = elements(el, "xfrm")[0];
  const off = transform ? children(transform, "off")[0] : undefined;
  const ext = transform ? children(transform, "ext")[0] : undefined;
  const fallback = role === "title" ? { x: 5, y: 5, w: 90, h: 15 } : { x: 5, y: 24, w: 90, h: 66 };
  if (!off || !ext) return { ...fallback, rotation: 0 };
  const x = Number(off.getAttribute("x") || 0), y = Number(off.getAttribute("y") || 0);
  const w = Number(ext.getAttribute("cx") || 0), h = Number(ext.getAttribute("cy") || 0);
  return {
    x: x / width * 100,
    y: y / height * 100,
    w: Math.max(0.1, w / width * 100),
    h: Math.max(0.1, h / height * 100),
    rotation: Number(transform?.getAttribute("rot") || 0) / 60000,
  };
}

function paragraphText(p: Element) {
  return elements(p, "t").map(t => t.textContent || "").join("").trim();
}

function textObject(sp: Element, id: string, index: number, width: number, height: number, theme: Record<string, string>): ImportedSlideObject | null {
  const paragraphs = elements(sp, "p").map(paragraphText).filter(Boolean);
  const fillShape = children(first(sp, "spPr"), "prstGeom").length > 0;
  if (!paragraphs.length && !fillShape) return null;
  const placeholder = first(sp, "ph")?.getAttribute("type") || "";
  const role = placeholder === "title" || placeholder === "ctrTitle" || (!placeholder && index === 0 && paragraphs.length) ? "title" : "body";
  const box = boxOf(sp, width, height, role);
  if (!paragraphs.length) {
    const spPr = first(sp, "spPr");
    return { id, kind: "shape", ...box, fill: colorFrom(first(spPr, "solidFill"), theme), border: colorFrom(first(first(spPr, "ln"), "solidFill"), theme), radius: first(spPr, "prstGeom")?.getAttribute("prst") === "roundRect" ? 8 : 0 };
  }
  const run = first(sp, "rPr") || first(sp, "defRPr") || first(sp, "endParaRPr");
  const paragraph = elements(sp, "p")[0];
  const pPr = paragraph ? children(paragraph, "pPr")[0] : undefined;
  const alignment = pPr?.getAttribute("algn");
  const fontSize = Number(run?.getAttribute("sz") || (role === "title" ? 3200 : 1800)) / 100;
  const fill = colorFrom(first(run, "solidFill"), theme) || "#111111";
  return {
    id, kind: "text", ...box, text: paragraphs.join("\n"), role,
    font: first(run, "latin")?.getAttribute("typeface") || "Calibri",
    fontSize, color: fill, bold: run?.getAttribute("b") === "1", italic: run?.getAttribute("i") === "1",
    align: alignment === "ctr" ? "center" : alignment === "r" ? "right" : alignment === "just" ? "justify" : "left",
    fill: colorFrom(first(first(sp, "spPr"), "solidFill"), theme),
  };
}

async function imageObject(zip: JSZip, pic: Element, path: string, rels: Map<string, string>, id: string, width: number, height: number): Promise<ImportedSlideObject | null> {
  const blip = elements(pic, "blip").find(el => !!attr(el, REL_NS, "embed"));
  const target = blip ? rels.get(attr(blip, REL_NS, "embed")) : undefined;
  const imagePath = target ? resolveTarget(path, target) : "";
  const imageFile = imagePath ? zip.file(imagePath) : null;
  if (!imageFile) return null;
  const extension = imagePath.split(".").pop()?.toLowerCase() || "png";
  const bytes = await imageFile.async("uint8array");
  const buffer = new ArrayBuffer(bytes.byteLength); new Uint8Array(buffer).set(bytes);
  const blob = new Blob([buffer], { type: MIME[extension] || "application/octet-stream" });
  return { id, kind: "image", ...boxOf(pic, width, height, "body"), blob, imageName: imagePath.split("/").pop() };
}

/** Lê a ordem, o tamanho, o fundo, as imagens e as caixas de texto editáveis de cada lâmina. */
export async function parsePowerPoint(input: Blob): Promise<ImportedPowerPointSlide[]> {
  const zip = await JSZip.loadAsync(input);
  const paths = await orderedSlidePaths(zip);
  if (!paths.length) throw new Error("Nenhuma lâmina foi encontrada nesta apresentação.");
  const presentation = xml(await zip.file("ppt/presentation.xml")!.async("text"));
  const size = elements(presentation, "sldSz")[0];
  const width = Number(size?.getAttribute("cx") || DEFAULT_WIDTH), height = Number(size?.getAttribute("cy") || DEFAULT_HEIGHT);
  const theme = await themeColors(zip);
  const slides: ImportedPowerPointSlide[] = [];
  for (const [index, path] of paths.entries()) {
    const doc = xml(await zip.file(path)!.async("text"));
    const imported: ImportedPowerPointSlide = { ...slideText(doc, index), width, height };
    const rels = await relationships(zip, `ppt/slides/_rels/${path.split("/").pop()}.rels`);
    imported.background = colorFrom(first(first(doc, "bg"), "solidFill"), theme) || "#ffffff";
    const tree = elements(doc, "spTree")[0];
    const objects: ImportedSlideObject[] = [];
    if (tree) {
      let objectIndex = 0;
      for (const el of Array.from(tree.children)) {
        const id = `ppt-${index + 1}-${objectIndex++}`;
        if (el.localName === "sp") {
          const object = textObject(el, id, objectIndex, width, height, theme);
          if (object) objects.push(object);
        } else if (el.localName === "pic") {
          const object = await imageObject(zip, el, path, rels, id, width, height);
          if (object) objects.push(object);
        } else if (el.localName === "graphicFrame") {
          const object = textObject(el, id, objectIndex, width, height, theme);
          if (object) objects.push(object);
        }
      }
    }
    imported.objects = objects;
    const firstImage = objects.find(object => object.kind === "image");
    imported.image = firstImage?.blob;
    imported.imageName = firstImage?.imageName;
    slides.push(imported);
  }
  return slides;
}
