import JSZip from "jszip";

export type ImportedPowerPointSlide = {
  title: string;
  lines: string[];
  image?: Blob;
  imageName?: string;
};

const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml" };

function xml(source: string) {
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("A apresentação contém um XML inválido.");
  return doc;
}

function elements(root: Document | Element, localName: string): Element[] {
  return Array.from(root.getElementsByTagNameNS("*", localName));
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

/** Lê textos e a primeira imagem de cada lâmina, na ordem real da apresentação. */
export async function parsePowerPoint(input: Blob): Promise<ImportedPowerPointSlide[]> {
  const zip = await JSZip.loadAsync(input);
  const paths = await orderedSlidePaths(zip);
  if (!paths.length) throw new Error("Nenhuma lâmina foi encontrada nesta apresentação.");
  const slides: ImportedPowerPointSlide[] = [];
  for (const [index, path] of paths.entries()) {
    const doc = xml(await zip.file(path)!.async("text"));
    const imported: ImportedPowerPointSlide = slideText(doc, index);
    const rels = await relationships(zip, `ppt/slides/_rels/${path.split("/").pop()}.rels`);
    const blip = elements(doc, "blip").find(el => !!attr(el, REL_NS, "embed"));
    const target = blip ? rels.get(attr(blip, REL_NS, "embed")) : undefined;
    const imagePath = target ? resolveTarget(path, target) : "";
    const imageFile = imagePath ? zip.file(imagePath) : null;
    if (imageFile) {
      const extension = imagePath.split(".").pop()?.toLowerCase() || "png";
      const bytes = await imageFile.async("uint8array");
      const buffer = new ArrayBuffer(bytes.byteLength); new Uint8Array(buffer).set(bytes);
      imported.image = new Blob([buffer], { type: MIME[extension] || "application/octet-stream" });
      imported.imageName = imagePath.split("/").pop();
    }
    slides.push(imported);
  }
  return slides;
}
