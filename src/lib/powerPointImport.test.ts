import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { parsePowerPoint } from "./powerPointImport";

const presentation = `<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId1"/></p:sldIdLst></p:presentation>`;
const presentationRels = `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>`;
const slide = (title: string, body: string, image = false) => `<?xml version="1.0"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:cSld><p:spTree><p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>${title}</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:txBody><a:p><a:r><a:t>${body}</a:t></a:r></a:p><a:p><a:r><a:t>Segundo tópico</a:t></a:r></a:p></p:txBody></p:sp>${image ? '<p:pic><p:blipFill><a:blip r:embed="rId1"/></p:blipFill></p:pic>' : ""}</p:spTree></p:cSld></p:sld>`;

describe("importação de apresentações", () => {
  it("mantém a ordem da apresentação, separa títulos e preserva parágrafos editáveis", async () => {
    const zip = new JSZip();
    zip.file("ppt/presentation.xml", presentation);
    zip.file("ppt/_rels/presentation.xml.rels", presentationRels);
    zip.file("ppt/slides/slide1.xml", slide("Depois", "Texto da segunda"));
    zip.file("ppt/slides/slide2.xml", slide("Antes", "Texto da primeira"));
    const result = await parsePowerPoint(await zip.generateAsync({ type: "blob" }));
    expect(result.map(s => s.title)).toEqual(["Antes", "Depois"]);
    expect(result[0].lines).toEqual(["Texto da primeira", "Segundo tópico"]);
  });

  it("preserva posição, dimensões e formatação das caixas de texto editáveis", async () => {
    const zip = new JSZip();
    zip.file("ppt/presentation.xml", presentation.replace('<p:sldId id="256" r:id="rId2"/>', "").replace("</p:presentation>", '<p:sldSz cx="12192000" cy="6858000"/></p:presentation>'));
    zip.file("ppt/_rels/presentation.xml.rels", presentationRels);
    zip.file("ppt/slides/slide1.xml", `<?xml version="1.0"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFAA00"/></a:solidFill></p:bgPr></p:bg><p:spTree><p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="1219200" y="1371600"/><a:ext cx="6096000" cy="2057400"/></a:xfrm></p:spPr><p:txBody><a:p><a:pPr algn="ctr"/><a:r><a:rPr sz="2400" b="1"><a:solidFill><a:srgbClr val="112233"/></a:solidFill><a:latin typeface="Georgia"/></a:rPr><a:t>Título fiel</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`);
    const [result] = await parsePowerPoint(await zip.generateAsync({ type: "blob" }));
    expect(result.background).toBe("#FFAA00");
    expect(result.objects?.[0]).toMatchObject({ kind: "text", text: "Título fiel", x: 10, y: 20, w: 50, h: 30, fontSize: 24, font: "Georgia", color: "#112233", bold: true, align: "center" });
  });

  it("recupera a imagem incorporada da lâmina", async () => {
    const zip = new JSZip();
    zip.file("ppt/presentation.xml", presentation.replace('<p:sldId id="256" r:id="rId2"/>', ""));
    zip.file("ppt/_rels/presentation.xml.rels", presentationRels);
    zip.file("ppt/slides/slide1.xml", slide("Com imagem", "Conteúdo", true));
    zip.file("ppt/slides/_rels/slide1.xml.rels", `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="../media/image1.png"/></Relationships>`);
    zip.file("ppt/media/image1.png", new Uint8Array([137, 80, 78, 71]));
    const [result] = await parsePowerPoint(await zip.generateAsync({ type: "blob" }));
    expect(result.imageName).toBe("image1.png");
    expect(result.image?.type).toBe("image/png");
    expect(result.image?.size).toBe(4);
  });

  it("recusa um arquivo que não é PPTX", async () => {
    const zip = new JSZip(); zip.file("olá.txt", "não é slide");
    await expect(parsePowerPoint(await zip.generateAsync({ type: "blob" }))).rejects.toThrow("não é uma apresentação PPTX válida");
  });
});
