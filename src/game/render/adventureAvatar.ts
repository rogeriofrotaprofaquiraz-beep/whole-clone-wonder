import * as THREE from "three";
import { historicalOutfit, type HistoricalOutfit } from "@/lib/adventureOutfits";

/** Personagem 3D da Aventura: proporções humanas, tecidos com textura e trajes de cada era. */
export type AvatarLook = {
  skin: THREE.Color;
  hair: THREE.Color;
  outfit?: string | null;
  accessories?: string[] | null;
};

const fabricCache = new Map<string, THREE.CanvasTexture>();
type Pattern = "weave" | "fur" | "silk" | "chain" | "leather" | "plain" | "hair";
function seeded(seed: number) {
  let value = seed;
  return () => { value = (value * 16807) % 2147483647; return value / 2147483647; };
}
/** Textura procedural de tecido, couro, pelo, malha metálica ou fios de cabelo. */
export function fabricTexture(base: string, accent: string, pattern: Pattern, repeat = 2) {
  const key = `${base}|${accent}|${pattern}|${repeat}`;
  const cached = fabricCache.get(key);
  if (cached) return cached;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  const random = seeded(key.length * 977 + base.charCodeAt(1) * 31);
  if (ctx) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accent;
    if (pattern === "weave") {
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < size; i += 4) { ctx.lineWidth = 1 + random(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i + random() * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + random() * 2, size); ctx.stroke(); }
    } else if (pattern === "fur") {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 2600; i++) { const x = random() * size, y = random() * size; ctx.lineWidth = 1 + random() * 1.5; ctx.strokeStyle = random() > 0.5 ? accent : base; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 3, y + 5, x + (random() - 0.3) * 6, y + 8 + random() * 8); ctx.stroke(); }
      ctx.globalAlpha = 0.25; ctx.fillStyle = accent;
      for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse(random() * size, random() * size, 10 + random() * 20, 6 + random() * 12, random() * 3, 0, Math.PI * 2); ctx.fill(); }
    } else if (pattern === "silk") {
      const gradient = ctx.createLinearGradient(0, 0, size, size);
      gradient.addColorStop(0, base); gradient.addColorStop(0.5, accent); gradient.addColorStop(1, base);
      ctx.globalAlpha = 0.35; ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
      for (let y = 16; y < size; y += 32) for (let x = 16; x < size; x += 32) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke(); }
    } else if (pattern === "chain") {
      ctx.globalAlpha = 0.9; ctx.lineWidth = 2;
      for (let y = 0; y < size + 8; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < size + 8; x += 8) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.stroke(); }
    } else if (pattern === "leather") {
      ctx.globalAlpha = 0.18; ctx.fillStyle = accent;
      for (let i = 0; i < 1500; i++) ctx.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
      ctx.globalAlpha = 0.35; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      ctx.strokeRect(6, 6, size - 12, size - 12);
    } else if (pattern === "hair") {
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < 900; i++) { const x = random() * size; ctx.lineWidth = 0.6 + random(); ctx.strokeStyle = random() > 0.5 ? accent : base; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, size * 0.3, x - 6, size * 0.6, x + (random() - 0.5) * 10, size); ctx.stroke(); }
    } else {
      ctx.globalAlpha = 0.08; ctx.fillStyle = accent;
      for (let i = 0; i < 900; i++) ctx.fillRect(random() * size, random() * size, 2, 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  fabricCache.set(key, texture);
  return texture;
}

function cloth(base: string, accent: string, pattern: Pattern, options: { metalness?: number; roughness?: number; sheen?: boolean } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: "#ffffff", map: fabricTexture(base, accent, pattern),
    roughness: options.roughness ?? (pattern === "silk" ? 0.4 : 0.85), metalness: options.metalness ?? 0,
    sheen: options.sheen === false ? 0 : 0.15, sheenColor: new THREE.Color(accent), sheenRoughness: 0.8,
  });
}
function part(geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number] = [0, 0, 0], rotation: [number, number, number] = [0, 0, 0], scale?: [number, number, number]) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position); item.rotation.set(...rotation);
  if (scale) item.scale.set(...scale);
  item.castShadow = true; item.receiveShadow = true;
  return item;
}
const lathe = (points: [number, number][], segments = 40) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

type Costume = {
  top: THREE.Material;           // tronco e mangas
  legs: THREE.Material;          // calças, saiote ou pernas nuas
  feet: THREE.Material;          // calçado
  bareArms?: boolean;
  bareLegs?: boolean;
  skirt?: { material: THREE.Material; length: number; flare: number };
  extras: (group: THREE.Group, ctx: { skin: THREE.Material; hairMat: THREE.Material }) => void;
};

function costumeFor(kind: HistoricalOutfit, skin: THREE.Material): Costume {
  const leather = cloth("#7a4e2d", "#3b2414", "leather", { roughness: 0.7 });
  const shoes = new THREE.MeshPhysicalMaterial({ color: "#2b1d14", roughness: 0.35, clearcoat: 0.6 });
  const bronze = new THREE.MeshStandardMaterial({ color: "#b0793b", metalness: 1, roughness: 0.32 });
  const iron = new THREE.MeshStandardMaterial({ color: "#8b9096", metalness: 1, roughness: 0.38 });
  const white = cloth("#f3efe6", "#d6cfbf", "weave");
  const lace = cloth("#fbfaf6", "#e2ddd0", "silk");
  switch (kind) {
    case "hide": {
      const fur = cloth("#8a6440", "#4a3220", "fur", { roughness: 1 });
      return { top: fur, legs: skin, feet: leather, bareArms: true, bareLegs: true, skirt: { material: fur, length: 0.55, flare: 0.62 }, extras: (g) => {
        g.add(part(new THREE.TorusGeometry(0.34, 0.09, 10, 24, Math.PI), fur, [0, 1.9, 0], [Math.PI / 2, 0.5, 0.6], [1, 0.75, 1]));
        g.add(part(new THREE.TorusGeometry(0.36, 0.035, 8, 32), leather, [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 0.75, 1]));
        for (const x of [-0.17, 0.17]) for (let i = 0; i < 3; i++) g.add(part(new THREE.TorusGeometry(0.11, 0.025, 6, 16), leather, [x, 0.22 + i * 0.12, 0.02], [Math.PI / 2, 0, 0]));
        const tooth = new THREE.MeshStandardMaterial({ color: "#efe6cf", roughness: 0.5 });
        for (let i = -2; i <= 2; i++) g.add(part(new THREE.ConeGeometry(0.025, 0.09, 8), tooth, [i * 0.06, 2.0 - Math.abs(i) * 0.02, 0.25], [Math.PI, 0, 0]));
      } };
    }
    case "linen": {
      const linen = cloth("#d9c9a3", "#a8956b", "weave");
      return { top: linen, legs: skin, feet: leather, bareLegs: true, skirt: { material: linen, length: 0.75, flare: 0.6 }, extras: (g) => {
        g.add(part(new THREE.TorusGeometry(0.37, 0.045, 8, 32), leather, [0, 1.12, 0], [Math.PI / 2, 0, 0], [1, 0.75, 1]));
        g.add(part(new THREE.BoxGeometry(0.12, 0.16, 0.06), leather, [0.18, 1.0, 0.3]));
      } };
    }
    case "bronze": {
      const wool = cloth("#8d3b2b", "#5a2116", "weave");
      return { top: wool, legs: skin, feet: leather, bareArms: true, bareLegs: true, skirt: { material: wool, length: 0.55, flare: 0.62 }, extras: (g) => {
        g.add(part(new THREE.SphereGeometry(0.42, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), bronze, [0, 1.42, 0.02], [0, 0, 0], [1, 1.25, 0.78]));
        for (const x of [-0.48, 0.48]) g.add(part(new THREE.TorusGeometry(0.1, 0.025, 8, 20), bronze, [x, 1.25, 0], [Math.PI / 2, 0, 0]));
        g.add(part(new THREE.TorusGeometry(0.37, 0.05, 8, 32), bronze, [0, 1.12, 0], [Math.PI / 2, 0, 0], [1, 0.75, 1]));
      } };
    }
    case "iron": {
      const tunic = cloth("#5d4a33", "#3a2c1d", "weave");
      const mail = new THREE.MeshStandardMaterial({ color: "#ffffff", map: fabricTexture("#4d5257", "#a9b0b8", "chain", 6), metalness: 0.9, roughness: 0.45 });
      return { top: mail, legs: cloth("#4a3b2a", "#2a2017", "weave"), feet: leather, skirt: { material: tunic, length: 0.7, flare: 0.6 }, extras: (g) => {
        g.add(part(new THREE.SphereGeometry(0.37, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), iron, [0, 2.55, -0.01], [0, 0, 0], [1, 1.05, 1]));
        g.add(part(new THREE.BoxGeometry(0.05, 0.22, 0.05), iron, [0, 2.48, 0.35]));
        g.add(part(new THREE.TorusGeometry(0.37, 0.05, 8, 32), leather, [0, 1.12, 0], [Math.PI / 2, 0, 0], [1, 0.75, 1]));
      } };
    }
    case "toga": {
      const drape = cloth("#7c2d3a", "#4e1a24", "weave");
      return { top: white, legs: skin, feet: leather, bareLegs: true, skirt: { material: white, length: 1.0, flare: 0.58 }, extras: (g) => {
        g.add(part(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 16), drape, [0.02, 1.48, 0.02], [0, 0, 0.62], [1, 1, 3.6]));
        g.add(part(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshStandardMaterial({ color: "#d4a73a", metalness: 1, roughness: 0.25 }), [-0.32, 1.98, 0.2]));
      } };
    }
    case "hanfu": {
      const silk = cloth("#1f4f7a", "#c9a447", "silk", { roughness: 0.35 });
      const sash = cloth("#b8322a", "#e0b04a", "silk");
      return { top: silk, legs: silk, feet: shoes, skirt: { material: silk, length: 1.35, flare: 0.66 }, extras: (g) => {
        g.add(part(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 32), sash, [0, 1.2, 0], [0, 0, 0], [1, 1, 0.76]));
        g.add(part(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 24), new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.6 }), [0, 2.78, -0.04]));
        for (const x of [-0.25, 0.25]) g.add(part(new THREE.BoxGeometry(0.32, 0.04, 0.08), new THREE.MeshStandardMaterial({ color: "#141414" }), [x * 1.4, 2.76, -0.12]));
      } };
    }
    case "alchemist": {
      const robe = cloth("#3a2d4d", "#1e1729", "weave");
      return { top: robe, legs: robe, feet: shoes, skirt: { material: robe, length: 1.45, flare: 0.7 }, extras: (g) => {
        g.add(part(new THREE.SphereGeometry(0.42, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.6), robe, [0, 2.48, -0.12], [-0.25, 0, 0], [1, 1.1, 1]));
        g.add(part(new THREE.BoxGeometry(0.55, 0.95, 0.04), leather, [0, 1.3, 0.3]));
        g.add(part(new THREE.TorusGeometry(0.06, 0.015, 8, 16), new THREE.MeshStandardMaterial({ color: "#d4a73a", metalness: 1, roughness: 0.2 }), [0, 1.85, 0.3]));
      } };
    }
    case "baroque": {
      const coat = cloth("#6b2430", "#d4a73a", "weave");
      return { top: coat, legs: cloth("#3d2a20", "#2a1b13", "weave"), feet: shoes, skirt: { material: coat, length: 0.85, flare: 0.6 }, extras: (g) => {
        for (let i = 0; i < 4; i++) g.add(part(new THREE.SphereGeometry(0.07 - i * 0.008, 12, 12), lace, [0, 1.98 - i * 0.07, 0.3]));
        const wig = new THREE.MeshStandardMaterial({ color: "#ece6da", roughness: 0.9 });
        for (const x of [-0.33, 0.33]) for (let i = 0; i < 4; i++) g.add(part(new THREE.SphereGeometry(0.11, 16, 12), wig, [x, 2.55 - i * 0.14, -0.05]));
        g.add(part(new THREE.SphereGeometry(0.37, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), wig, [0, 2.52, -0.02]));
        for (const x of [-0.2, 0.2]) g.add(part(new THREE.BoxGeometry(0.12, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: "#d4d4d4", metalness: 1, roughness: 0.2 }), [x, 0.08, 0.2]));
      } };
    }
    case "georgian": {
      const coat = cloth("#24406b", "#c9a447", "weave");
      const vest = cloth("#d8b25a", "#8a6a20", "silk");
      return { top: coat, legs: white, feet: shoes, skirt: { material: coat, length: 0.85, flare: 0.58 }, extras: (g, { hairMat }) => {
        g.add(part(new THREE.BoxGeometry(0.42, 0.75, 0.08), vest, [0, 1.55, 0.27]));
        for (let i = 0; i < 4; i++) g.add(part(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshStandardMaterial({ color: "#d4a73a", metalness: 1, roughness: 0.2 }), [0, 1.3 + i * 0.15, 0.32]));
        g.add(part(new THREE.ConeGeometry(0.08, 0.22, 12), lace, [0, 1.92, 0.3], [Math.PI, 0, 0]));
        g.add(part(new THREE.CapsuleGeometry(0.05, 0.25, 6, 12), hairMat, [0, 2.25, -0.35], [0.3, 0, 0]));
      } };
    }
    case "regency": {
      const coat = cloth("#1d2433", "#3a455c", "weave");
      return { top: coat, legs: cloth("#c8b99a", "#9c8d70", "weave"), feet: shoes, extras: (g) => {
        g.add(part(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 24), lace, [0, 2.04, 0.02]));
        for (const x of [-0.18, 0.18]) g.add(part(new THREE.BoxGeometry(0.16, 0.8, 0.05), coat, [x, 0.85, -0.25], [0.12, 0, 0]));
        g.add(part(new THREE.BoxGeometry(0.4, 0.5, 0.05), cloth("#e9e3d3", "#c9bfa8", "weave"), [0, 1.65, 0.27]));
      } };
    }
    case "victorian": {
      const coat = cloth("#1b1b1f", "#34343c", "weave");
      return { top: coat, legs: cloth("#3a3a40", "#55555c", "weave"), feet: shoes, skirt: { material: coat, length: 0.75, flare: 0.56 }, extras: (g) => {
        g.add(part(new THREE.BoxGeometry(0.4, 0.62, 0.06), cloth("#6b6b72", "#8a8a92", "weave"), [0, 1.6, 0.27]));
        g.add(part(new THREE.BoxGeometry(0.2, 0.08, 0.05), new THREE.MeshStandardMaterial({ color: "#7a1d2a", roughness: 0.5 }), [0, 1.98, 0.3]));
        g.add(part(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: "#d4a73a", metalness: 1, roughness: 0.2 }), [0.1, 1.45, 0.31]));
      } };
    }
    case "labcoat": {
      const coat = cloth("#f6f7f8", "#d9dde2", "weave");
      return { top: coat, legs: cloth("#2d3340", "#40485a", "weave"), feet: shoes, skirt: { material: coat, length: 1.05, flare: 0.58 }, extras: (g) => {
        g.add(part(new THREE.BoxGeometry(0.1, 0.45, 0.04), new THREE.MeshStandardMaterial({ color: "#1f3a6b", roughness: 0.5 }), [0, 1.72, 0.3]));
        g.add(part(new THREE.BoxGeometry(0.16, 0.12, 0.03), coat, [-0.2, 1.65, 0.3]));
        g.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), new THREE.MeshStandardMaterial({ color: "#1f3a6b" }), [-0.18, 1.72, 0.32]));
      } };
    }
  }
}

export function makeAdventureAvatar(look: AvatarLook, eraIndex: number) {
  const group = new THREE.Group();
  const costume = historicalOutfit(eraIndex);
  group.userData.costume = costume.kind;
  const skin = new THREE.MeshPhysicalMaterial({ color: look.skin.clone().offsetHSL(0, 0.05, -0.08), roughness: 0.62, sheen: 0.1, sheenColor: look.skin, clearcoat: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: look.hair, map: fabricTexture("#9a9a9a", "#ffffff", "hair", 1), roughness: 0.55 });
  const dress = costumeFor(costume.kind, skin);
  if (look.outfit === "outfit_futurista") (dress.top as THREE.MeshPhysicalMaterial).color = new THREE.Color("#bfe8ff");

  // Tronco anatômico (cintura mais fina, peito e ombros largos).
  const torso = part(lathe([[0.001, 1.05], [0.34, 1.07], [0.31, 1.3], [0.36, 1.6], [0.41, 1.85], [0.3, 2.0], [0.12, 2.06], [0.001, 2.07]]), dress.top);
  torso.scale.z = 0.72; group.add(torso);
  const hips = part(new THREE.SphereGeometry(0.35, 32, 16), dress.legs, [0, 1.03, 0], [0, 0, 0], [1, 0.55, 0.75]); group.add(hips);
  if (dress.skirt) {
    const { material, length, flare } = dress.skirt;
    const skirt = part(new THREE.CylinderGeometry(0.37, flare, length, 32, 4, true), material, [0, 1.12 - length / 2, 0], [0, 0, 0], [1, 1, 0.78]);
    (material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    group.add(skirt);
  }
  // Pescoço e cabeça com queixo, maçãs do rosto, pálpebras e íris.
  group.add(part(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 20), skin, [0, 2.12, 0]));
  const head = part(new THREE.SphereGeometry(0.33, 64, 48), skin, [0, 2.46, 0], [0, 0, 0], [0.9, 1.06, 0.96]); group.add(head);
  group.add(part(new THREE.SphereGeometry(0.2, 32, 24), skin, [0, 2.3, 0.1], [0, 0, 0], [1.1, 0.8, 1]));
  for (const x of [-0.14, 0.14]) group.add(part(new THREE.SphereGeometry(0.08, 20, 16), skin, [x, 2.38, 0.24], [0, 0, 0], [1, 0.8, 0.6]));
  for (const x of [-0.3, 0.3]) group.add(part(new THREE.SphereGeometry(0.07, 20, 16), skin, [x, 2.45, 0], [0, 0, 0], [0.5, 1, 0.65]));
  const sclera = new THREE.MeshPhysicalMaterial({ color: "#f7f4ee", roughness: 0.15, clearcoat: 1 });
  const iris = new THREE.MeshPhysicalMaterial({ color: "#5a3a22", roughness: 0.2, clearcoat: 1 });
  const pupil = new THREE.MeshBasicMaterial({ color: "#0b0b0b" });
  const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (const x of [-0.11, 0.11]) {
    group.add(part(new THREE.SphereGeometry(0.058, 24, 16), sclera, [x, 2.49, 0.26], [0, 0, 0], [1, 0.78, 0.6]));
    group.add(part(new THREE.CircleGeometry(0.03, 24), iris, [x, 2.49, 0.296]));
    group.add(part(new THREE.CircleGeometry(0.014, 16), pupil, [x, 2.49, 0.298]));
    group.add(part(new THREE.CircleGeometry(0.007, 8), shine, [x + 0.01, 2.5, 0.3]));
    group.add(part(new THREE.SphereGeometry(0.062, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), skin, [x, 2.5, 0.255], [0.25, 0, 0], [1, 0.8, 0.65]));
    group.add(part(new THREE.CapsuleGeometry(0.014, 0.08, 4, 8), hairMat, [x, 2.585, 0.28], [0, 0, Math.PI / 2 + (x < 0 ? 0.12 : -0.12)]));
  }
  group.add(part(new THREE.ConeGeometry(0.045, 0.12, 16), skin, [0, 2.42, 0.31], [Math.PI / 2.4, 0, 0]));
  const lips = new THREE.MeshPhysicalMaterial({ color: look.skin.clone().offsetHSL(-0.02, 0.15, -0.12), roughness: 0.35, clearcoat: 0.3 });
  group.add(part(new THREE.CapsuleGeometry(0.018, 0.08, 4, 12), lips, [0, 2.31, 0.28], [0, 0, Math.PI / 2]));
  // Cabelo com volume e fios.
  if (!["baroque", "iron"].includes(costume.kind)) {
    group.add(part(new THREE.SphereGeometry(0.355, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, [0, 2.5, -0.02], [-0.12, 0, 0]));
    group.add(part(new THREE.SphereGeometry(0.33, 32, 20, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.45), hairMat, [0, 2.45, -0.03]));
    // Franja sobre a testa e, na Pré-História, cabelo comprido caindo nas costas.
    group.add(part(new THREE.CapsuleGeometry(0.06, 0.34, 6, 16), hairMat, [0, 2.66, 0.2], [-0.5, 0, Math.PI / 2], [1, 1, 0.7]));
    if (costume.kind === "hide") for (let index = 0; index < 5; index++) {
      const t = index / 4 - 0.5;
      group.add(part(new THREE.CapsuleGeometry(0.06, 0.42, 6, 12), hairMat, [t * 0.5, 2.25, -0.27 + Math.abs(t) * 0.1], [-0.15, 0, t * 0.3]));
    }
  }
  // Braços com mangas, antebraço e mão com dedos; pernas com calçado da época.
  const limbs: THREE.Object3D[] = [];
  const hands: THREE.Object3D[] = [];
  const glove = look.accessories?.includes("acc_luvas") ? new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.7 }) : null;
  const wide = costume.kind === "hanfu" || costume.kind === "alchemist";
  for (const x of [-0.47, 0.47]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 1.93, 0);
    pivot.add(part(new THREE.SphereGeometry(0.14, 20, 16), dress.bareArms ? skin : dress.top, [0, -0.02, 0]));
    pivot.add(part(new THREE.CapsuleGeometry(0.105, 0.3, 8, 20), dress.bareArms ? skin : dress.top, [0, -0.24, 0]));
    const forearm = dress.bareArms ? skin : dress.top;
    pivot.add(part(wide ? new THREE.CylinderGeometry(0.1, 0.2, 0.42, 20, 1, true) : new THREE.CapsuleGeometry(0.09, 0.3, 8, 20), forearm, [0, -0.6, 0]));
    if (!dress.bareArms) pivot.add(part(new THREE.CapsuleGeometry(0.075, 0.12, 6, 12), skin, [0, -0.72, 0]));
    const hand = new THREE.Group(); hand.position.set(0, -0.88, 0.02);
    const handMat = glove ?? skin;
    hand.add(part(new THREE.BoxGeometry(0.14, 0.15, 0.07, 2, 2, 2), handMat, [0, 0, 0]));
    for (let f = 0; f < 4; f++) hand.add(part(new THREE.CapsuleGeometry(0.018, 0.07, 4, 8), handMat, [-0.05 + f * 0.033, -0.11, 0.01], [0.2, 0, 0]));
    hand.add(part(new THREE.CapsuleGeometry(0.02, 0.06, 4, 8), handMat, [x < 0 ? 0.08 : -0.08, -0.03, 0.03], [0, 0, x < 0 ? -0.7 : 0.7]));
    pivot.add(hand); hands.push(hand);
    group.add(pivot); limbs.push(pivot);
  }
  for (const x of [-0.18, 0.18]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 1.0, 0);
    pivot.add(part(new THREE.CapsuleGeometry(0.135, 0.38, 8, 20), dress.legs, [0, -0.26, 0]));
    pivot.add(part(new THREE.CapsuleGeometry(0.11, 0.36, 8, 20), dress.bareLegs ? skin : dress.legs, [0, -0.66, 0]));
    pivot.add(part(new THREE.CapsuleGeometry(0.1, 0.18, 8, 16), dress.feet, [0, -0.93, 0.08], [Math.PI / 2, 0, 0], [1, 1, 0.8]));
    pivot.add(part(new THREE.BoxGeometry(0.2, 0.04, 0.34), dress.feet, [0, -1.0, 0.08]));
    group.add(pivot); limbs.push(pivot);
  }
  dress.extras(group, { skin, hairMat });
  if (look.outfit === "outfit_heroi") {
    const cape = part(new THREE.PlaneGeometry(0.9, 1.4, 8, 8), new THREE.MeshStandardMaterial({ color: "#b3261e", roughness: 0.6, side: THREE.DoubleSide }), [0, 1.3, -0.34], [0.12, 0, 0]);
    group.add(cape);
  }
  if (look.accessories?.includes("acc_mochila")) group.add(part(new THREE.BoxGeometry(0.48, 0.58, 0.24, 2, 2, 2), cloth("#5b4632", "#2e2318", "leather"), [0, 1.55, -0.38]));
  if (look.accessories?.some((item) => item.includes("oculos"))) {
    const rim = new THREE.MeshStandardMaterial({ color: "#2b2b2b", metalness: 0.6, roughness: 0.3 });
    for (const x of [-0.11, 0.11]) group.add(part(new THREE.TorusGeometry(0.068, 0.012, 8, 24), rim, [x, 2.49, 0.31]));
    group.add(part(new THREE.CapsuleGeometry(0.008, 0.06, 4, 6), rim, [0, 2.5, 0.31], [0, 0, Math.PI / 2]));
  }
  group.userData.limbs = limbs;
  group.userData.hands = hands;
  return group;
}
