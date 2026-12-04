import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EraResource } from "@/lib/chemistryEras";

/** Modelos procedurais detalhados (PBR) dos recursos da Aventura dos Elementos. */

function rng(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  return value >>> 0;
}

const textureCache = new Map<string, THREE.CanvasTexture>();
/** Textura de ruído com manchas e fibras para pedra, madeira, argila e papel. */
export function surfaceTexture(base: string, accent: string, style: "speckle" | "grain" | "paper" = "speckle", repeat = 1) {
  const key = `${base}|${accent}|${style}|${repeat}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const context = canvas.getContext("2d");
  const random = rng(hash(key));
  if (context) {
    context.fillStyle = base; context.fillRect(0, 0, size, size);
    if (style === "grain") {
      for (let line = 0; line < 70; line++) {
        context.strokeStyle = accent; context.globalAlpha = 0.15 + random() * 0.3; context.lineWidth = 1 + random() * 2.5;
        const x = random() * size;
        context.beginPath(); context.moveTo(x, 0);
        for (let y = 0; y <= size; y += 16) context.lineTo(x + Math.sin(y / 30 + line) * 4, y);
        context.stroke();
      }
    } else {
      const spots = style === "paper" ? 900 : 2600;
      for (let index = 0; index < spots; index++) {
        context.globalAlpha = style === "paper" ? 0.05 : 0.08 + random() * 0.22;
        context.fillStyle = random() > 0.5 ? accent : base;
        const radius = style === "paper" ? 1 + random() * 3 : 0.5 + random() * 2.5;
        context.beginPath(); context.arc(random() * size, random() * size, radius, 0, Math.PI * 2); context.fill();
      }
    }
    context.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  textureCache.set(key, texture);
  return texture;
}

type MaterialOptions = { roughness?: number; metalness?: number; map?: THREE.Texture; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number };
const standard = (color: string, options: MaterialOptions = {}) => new THREE.MeshStandardMaterial({
  color, roughness: options.roughness ?? 0.75, metalness: options.metalness ?? 0, map: options.map,
  emissive: options.emissive ? new THREE.Color(options.emissive) : undefined, emissiveIntensity: options.emissiveIntensity ?? 1,
  transparent: options.transparent, opacity: options.opacity ?? 1,
});
const glass = (tint = "#e8f4ff") => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0, transmission: 1, thickness: 0.25, ior: 1.5, transparent: true, opacity: 0.55, depthWrite: false });
const metal = (color: string, roughness = 0.28) => standard(color, { metalness: 1, roughness });

function part(geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number] = [0, 0, 0], rotation: [number, number, number] = [0, 0, 0]) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position); item.rotation.set(...rotation);
  item.castShadow = true; item.receiveShadow = true;
  return item;
}

/** Pedra irregular e lisa: esfera indexada com deslocamento determinístico. */
export function rockGeometry(radius: number, seed: number, squash = 0.75) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  const random = rng(seed);
  const bumps = Array.from({ length: 6 }, () => new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize());
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < position.count; index++) {
    vertex.fromBufferAttribute(position, index);
    const direction = vertex.clone().normalize();
    let scale = 1;
    bumps.forEach((bump, bumpIndex) => { scale += Math.max(0, direction.dot(bump)) ** 3 * (bumpIndex % 2 ? -0.18 : 0.22); });
    vertex.multiplyScalar(scale); vertex.y *= squash;
    position.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
function rock(radius: number, seed: number, material: THREE.Material, position: [number, number, number] = [0, radius * 0.7, 0]) {
  return part(rockGeometry(radius, seed), material, position, [0, seed % 6, 0]);
}
function lathe(points: [number, number][], material: THREE.Material, segments = 40) {
  return part(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments), material);
}
function crystals(color: string, count: number, seed: number, options: { needle?: boolean; opacity?: number } = {}) {
  const group = new THREE.Group();
  const random = rng(seed);
  const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, transmission: options.opacity ? 0.4 : 0, transparent: !!options.opacity, opacity: options.opacity ?? 1, clearcoat: 1 });
  for (let index = 0; index < count; index++) {
    const height = (options.needle ? 0.5 : 0.3) + random() * 0.4;
    const width = options.needle ? 0.04 + random() * 0.03 : 0.1 + random() * 0.08;
    const prism = part(new THREE.CylinderGeometry(width * 0.6, width, height, 6), material);
    const tip = part(new THREE.ConeGeometry(width * 0.6, width * 1.6, 6), material, [0, height / 2 + width * 0.8, 0]);
    const crystal = new THREE.Group(); crystal.add(prism, tip);
    crystal.position.set((random() - 0.5) * 0.6, height / 2, (random() - 0.5) * 0.6);
    crystal.rotation.set((random() - 0.5) * 0.9, random() * 3, (random() - 0.5) * 0.9);
    group.add(crystal);
  }
  return group;
}
function labelTexture(lines: string[], background = "#f4ead2", ink = "#3b2a17") {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 512;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = background; context.fillRect(0, 0, 512, 512);
    context.fillStyle = ink; context.font = "bold 64px Georgia, serif"; context.textAlign = "center";
    lines.forEach((line, index) => context.fillText(line, 256, 140 + index * 110, 460));
    context.strokeStyle = ink; context.globalAlpha = 0.35; context.lineWidth = 3;
    for (let y = 380; y < 480; y += 28) { context.beginPath(); context.moveTo(60, y); context.lineTo(452, y); context.stroke(); }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
function smallFlame(scale = 1) {
  const group = new THREE.Group();
  group.add(part(new THREE.SphereGeometry(0.12 * scale, 16, 16).scale(1, 2.2, 1), standard("#ff8a1f", { emissive: "#ff6a00", emissiveIntensity: 3, transparent: true, opacity: 0.9 }), [0, 0.2 * scale, 0]));
  group.add(part(new THREE.SphereGeometry(0.06 * scale, 12, 12).scale(1, 2, 1), standard("#fff2a8", { emissive: "#ffe27a", emissiveIntensity: 4 }), [0, 0.14 * scale, 0]));
  group.traverse((object) => { if (object instanceof THREE.Mesh) object.castShadow = false; });
  return group;
}

const bark = () => standard("#6b4a2b", { map: surfaceTexture("#6b4a2b", "#2e1d0f", "grain"), roughness: 0.95 });
const stone = () => standard("#8d8a83", { map: surfaceTexture("#8d8a83", "#4f4c47"), roughness: 0.9 });
const clay = () => standard("#b5784a", { map: surfaceTexture("#b5784a", "#7a4a2a"), roughness: 0.85 });
const paper = () => standard("#efe3c4", { map: surfaceTexture("#efe3c4", "#b9a57a", "paper"), roughness: 0.95 });
const brass = () => metal("#c9a441", 0.32);
const copper = () => metal("#b87333", 0.3);
const lightWood = () => standard("#a77b4f", { map: surfaceTexture("#a77b4f", "#6e4b2b", "grain"), roughness: 0.7 });

function branches(seed: number) {
  const group = new THREE.Group();
  const random = rng(seed);
  const material = bark();
  for (let index = 0; index < 4; index++) {
    const length = 1.2 + random() * 0.5;
    const stick = part(new THREE.CylinderGeometry(0.05 + random() * 0.03, 0.08 + random() * 0.03, length, 10), material, [(random() - 0.5) * 0.4, 0.1 + index * 0.06, (random() - 0.5) * 0.3], [Math.PI / 2, 0, (random() - 0.5) * 1.2]);
    group.add(stick);
    const twig = part(new THREE.CylinderGeometry(0.015, 0.03, 0.4, 6), material, [stick.position.x, stick.position.y + 0.1, stick.position.z + 0.2], [0.6, 0, random()]);
    group.add(twig);
  }
  return group;
}
function grassTuft(seed: number) {
  const random = rng(seed);
  const blade = new THREE.ConeGeometry(0.025, 0.9, 4);
  blade.translate(0, 0.45, 0);
  const tuft = new THREE.InstancedMesh(blade, standard("#c9b26a", { roughness: 0.9 }), 70);
  const matrix = new THREE.Matrix4(); const color = new THREE.Color();
  for (let index = 0; index < 70; index++) {
    const angle = random() * Math.PI * 2, radius = random() * 0.35;
    const euler = new THREE.Euler((random() - 0.5) * 0.8, random() * 3, (random() - 0.5) * 0.8);
    matrix.compose(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius), new THREE.Quaternion().setFromEuler(euler), new THREE.Vector3(1, 0.6 + random() * 0.7, 1));
    tuft.setMatrixAt(index, matrix);
    tuft.setColorAt(index, color.setHSL(0.12 + random() * 0.04, 0.45, 0.45 + random() * 0.2));
  }
  tuft.castShadow = true;
  return tuft;
}
function coal(seed: number) {
  const group = new THREE.Group();
  const material = standard("#1d1b1a", { map: surfaceTexture("#1d1b1a", "#3b3734"), roughness: 0.65, metalness: 0.15 });
  [[0, 0.18, 0, 0.25], [0.32, 0.14, 0.1, 0.18], [-0.28, 0.13, 0.15, 0.17], [0.05, 0.12, -0.3, 0.16]].forEach(([x, y, z, r], index) => group.add(rock(r, seed + index, material, [x, y, z])));
  return group;
}
function ingot(color: string) {
  const group = new THREE.Group();
  const bar = new THREE.CylinderGeometry(0.32, 0.42, 0.22, 4, 1);
  bar.rotateY(Math.PI / 4); bar.scale(1.6, 1, 0.8);
  group.add(part(bar, metal(color), [0, 0.11, 0]));
  group.add(part(bar.clone(), metal(color), [0.2, 0.33, 0.05], [0, 0.3, 0]));
  return group;
}
function flask(withCork = false) {
  const group = new THREE.Group();
  const body = lathe([[0.01, 0], [0.28, 0.02], [0.4, 0.18], [0.38, 0.4], [0.14, 0.62], [0.1, 0.9], [0.12, 0.95]], glass());
  group.add(body);
  group.add(lathe([[0.01, 0.01], [0.3, 0.03], [0.37, 0.2], [0.33, 0.3], [0.01, 0.3]], standard("#5fb3e8", { roughness: 0.1, transparent: true, opacity: 0.7 })));
  if (withCork) group.add(part(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 16), standard("#a0764c", { roughness: 0.9 }), [0, 0.98, 0]));
  return group;
}
function balance() {
  const group = new THREE.Group();
  const material = brass();
  group.add(part(new THREE.CylinderGeometry(0.35, 0.42, 0.1, 32), lightWood(), [0, 0.05, 0]));
  group.add(part(new THREE.CylinderGeometry(0.04, 0.05, 1, 16), material, [0, 0.6, 0]));
  group.add(part(new THREE.BoxGeometry(1.2, 0.04, 0.05), material, [0, 1.08, 0]));
  for (const x of [-0.55, 0.55]) {
    group.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 6), material, [x, 0.88, 0]));
    group.add(part(new THREE.CylinderGeometry(0.22, 0.16, 0.05, 32), material, [x, 0.66, 0]));
  }
  return group;
}
function scroll(lines: string[]) {
  const group = new THREE.Group();
  const sheet = part(new THREE.PlaneGeometry(0.9, 0.9), standard("#efe3c4", { map: labelTexture(lines), roughness: 0.95, }), [0, 0.03, 0.1], [-Math.PI / 2, 0, 0]);
  (sheet.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  group.add(sheet);
  group.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 20), paper(), [0, 0.07, -0.4], [0, 0, Math.PI / 2]));
  return group;
}
function clipboard(lines: string[]) {
  const group = new THREE.Group();
  group.add(part(new THREE.BoxGeometry(0.8, 1.05, 0.04), lightWood()));
  group.add(part(new THREE.PlaneGeometry(0.7, 0.9), standard("#ffffff", { map: labelTexture(lines, "#fbf8ef", "#1f2937"), roughness: 0.9 }), [0, -0.03, 0.025]));
  group.add(part(new THREE.BoxGeometry(0.3, 0.08, 0.06), metal("#9aa1a8"), [0, 0.5, 0.03]));
  group.rotation.x = -0.35; group.position.y = 0.55;
  const holder = new THREE.Group(); holder.add(group);
  return holder;
}

const BUILDERS: Record<string, () => THREE.Object3D> = {
  galho: () => branches(11),
  silex: () => { const group = new THREE.Group(); const material = standard("#3d3a36", { map: surfaceTexture("#3d3a36", "#6b655c"), roughness: 0.3, metalness: 0.05 }); group.add(rock(0.38, 7, material), rock(0.24, 9, material, [0.42, 0.16, 0.12])); return group; },
  capim: () => grassTuft(5),
  "minerio-cobre": () => { const group = new THREE.Group(); group.add(rock(0.5, 21, stone())); const random = rng(4); for (let index = 0; index < 9; index++) { const nodule = part(new THREE.SphereGeometry(0.06 + random() * 0.06, 12, 12), index % 3 ? copper() : standard("#2fa58a", { roughness: 0.4 })); const direction = new THREE.Vector3(random() - 0.5, random() * 0.6, random() - 0.5).normalize(); nodule.position.copy(direction.multiplyScalar(0.42)).add(new THREE.Vector3(0, 0.35, 0)); group.add(nodule); } return group; },
  "forno-cobre": () => { const group = new THREE.Group(); group.add(part(new THREE.SphereGeometry(0.75, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), standard("#8a7a6b", { map: surfaceTexture("#8a7a6b", "#4d4038"), roughness: 0.95 }))); group.add(part(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 24, 1, false, 0, Math.PI), standard("#120a05", { emissive: "#ff5a1a", emissiveIntensity: 1.4 }), [0, 0.18, 0.66], [Math.PI / 2, 0, 0])); group.add(part(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 20), stone(), [0, 0.85, 0])); return group; },
  "cobre-bronze": () => ingot("#b87333"),
  estanho: () => ingot("#c4c9cf"),
  hematita: () => { const group = new THREE.Group(); const material = standard("#5a2b24", { map: surfaceTexture("#5a2b24", "#2a1512"), roughness: 0.45, metalness: 0.35 }); group.add(rock(0.45, 31, material), rock(0.22, 33, material, [0.45, 0.15, -0.1])); return group; },
  fole: () => { const group = new THREE.Group(); const wood = lightWood(); group.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 3), wood, [0, 0.12, 0], [0, Math.PI / 2, 0])); group.add(part(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 3), wood, [0, 0.42, 0], [0.12, Math.PI / 2, 0])); group.add(part(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 3), standard("#6d4529", { roughness: 0.8 }), [0, 0.27, 0], [0, Math.PI / 2, 0])); group.add(part(new THREE.ConeGeometry(0.06, 0.55, 16), metal("#7b7f85"), [0.58, 0.27, 0], [0, 0, Math.PI / 2])); return group; },
  "agua-dest": () => { const group = new THREE.Group(); group.add(lathe([[0.01, 0], [0.38, 0.03], [0.5, 0.25], [0.55, 0.42], [0.5, 0.42], [0.45, 0.27], [0.01, 0.08]], clay())); group.add(part(new THREE.CircleGeometry(0.47, 40), new THREE.MeshPhysicalMaterial({ color: "#3d8fc4", roughness: 0.03, transmission: 0.6, transparent: true, opacity: 0.85 }), [0, 0.34, 0], [-Math.PI / 2, 0, 0])); return group; },
  "vidro-dest": () => flask(),
  "calor-dest": () => { const group = new THREE.Group(); group.add(lathe([[0.01, 0], [0.3, 0.02], [0.34, 0.14], [0.12, 0.22], [0.06, 0.3], [0.01, 0.3]], clay())); const flame = smallFlame(1.3); flame.position.y = 0.3; group.add(flame); return group; },
  salitre: () => crystals("#f4f4f0", 9, 41, { needle: true }),
  "carvao-cobre": () => coal(51), "carvao-bronze": () => coal(52), "carvao-ferro": () => coal(53), "carvao-polvora": () => coal(54),
  enxofre: () => { const group = crystals("#f2d227", 8, 61); group.add(rock(0.3, 62, standard("#d9b81c", { roughness: 0.55 }), [0, 0.12, 0])); return group; },
  alambique: () => { const group = new THREE.Group(); const material = copper(); group.add(lathe([[0.01, 0], [0.35, 0.05], [0.45, 0.35], [0.35, 0.65], [0.12, 0.8], [0.1, 0.9]], material)); const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0.3, 1.05, 0), new THREE.Vector3(0.7, 0.8, 0), new THREE.Vector3(0.85, 0.3, 0)]); group.add(part(new THREE.TubeGeometry(curve, 40, 0.035, 12), material)); return group; },
  cadinho: () => { const group = new THREE.Group(); group.add(lathe([[0.01, 0], [0.18, 0], [0.3, 0.45], [0.27, 0.46], [0.16, 0.06], [0.01, 0.06]], standard("#d8cdb8", { map: surfaceTexture("#d8cdb8", "#9b8f7b"), roughness: 0.8 }))); group.add(part(new THREE.CircleGeometry(0.22, 30), standard("#ffb347", { emissive: "#ff7b00", emissiveIntensity: 1.6 }), [0, 0.32, 0], [-Math.PI / 2, 0, 0])); return group; },
  registro: () => scroll(["Notas", "do ensaio"]),
  "livro-boyle": () => { const group = new THREE.Group(); group.add(part(new THREE.BoxGeometry(0.75, 0.16, 1), standard("#7a1f1f", { roughness: 0.6 }), [0, 0.08, 0])); group.add(part(new THREE.BoxGeometry(0.7, 0.13, 0.96), paper(), [0.03, 0.08, 0])); group.add(part(new THREE.PlaneGeometry(0.6, 0.85), standard("#7a1f1f", { map: labelTexture(["The", "Sceptical", "Chymist"], "#7a1f1f", "#e7c66b"), roughness: 0.6 }), [0, 0.165, 0], [-Math.PI / 2, 0, 0])); return group; },
  "balanca-boyle": balance, "balanca-lav": balance, "balanca-dalton": balance,
  "vidraria-boyle": () => { const group = flask(); group.position.x = -0.25; const rack = new THREE.Group(); rack.add(group); for (const x of [0.25, 0.42, 0.59]) { rack.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 20, 1, true), glass(), [x, 0.3, 0])); rack.add(part(new THREE.CylinderGeometry(0.055, 0.055, 0.25, 20), standard(x > 0.5 ? "#e05d5d" : "#5fbf7a", { roughness: 0.2, transparent: true, opacity: 0.8 }), [x, 0.13, 0])); } return rack; },
  ar: () => { const group = new THREE.Group(); const random = rng(71); for (let index = 0; index < 7; index++) group.add(part(new THREE.SphereGeometry(0.15 + random() * 0.2, 24, 24), new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.1, transmission: 0.9, transparent: true, opacity: 0.35, iridescence: 1 }), [(random() - 0.5) * 0.9, 0.3 + random() * 0.8, (random() - 0.5) * 0.9])); return group; },
  lente: () => { const group = new THREE.Group(); group.add(part(new THREE.TorusGeometry(0.32, 0.04, 16, 48), brass(), [0, 0.6, 0])); group.add(part(new THREE.SphereGeometry(0.32, 32, 16).scale(1, 1, 0.12), glass("#f4fbff"), [0, 0.6, 0])); group.add(part(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 16), lightWood(), [0, 0.06, 0], [0, 0, 0])); group.children[2].position.set(0, 0.1, 0); return group; },
  campanula: () => { const group = new THREE.Group(); group.add(part(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 40), lightWood(), [0, 0.04, 0])); group.add(lathe([[0.45, 0.08], [0.45, 0.7], [0.38, 0.95], [0.2, 1.05], [0.06, 1.1], [0.06, 1.2], [0.01, 1.2]], glass())); return group; },
  "frasco-lav": () => flask(true),
  "caderno-lav": () => clipboard(["m = m'", "10 g"]),
  esferas: () => { const group = new THREE.Group(); const random = rng(81); const colors = ["#b98c5a", "#d9d4c7", "#3f3f46", "#a33b2f"]; for (let index = 0; index < 6; index++) { const radius = 0.12 + random() * 0.12; group.add(part(new THREE.SphereGeometry(radius, 32, 24), standard(colors[index % 4], { roughness: 0.45, map: surfaceTexture(colors[index % 4], "#00000033", "grain") }), [(random() - 0.5) * 0.8, radius, (random() - 0.5) * 0.8])); } return group; },
  massas: () => clipboard(["H = 1", "O = 7"]),
  cianato: () => crystals("#eef2f6", 10, 91),
  "calor-ureia": () => { const group = new THREE.Group(); group.add(part(new THREE.CylinderGeometry(0.2, 0.25, 0.35, 32), glass(), [0, 0.175, 0])); group.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), metal("#9aa1a8"), [0, 0.38, 0])); const flame = smallFlame(1.2); flame.position.y = 0.4; group.add(flame); return group; },
  cristais: () => crystals("#ffffff", 14, 95, { needle: true, opacity: 0.85 }),
  cartas: () => { const group = new THREE.Group(); ["Na", "K", "Li", "Ga?"].forEach((symbol, index) => group.add(part(new THREE.BoxGeometry(0.5, 0.01, 0.7), [standard("#f8f5ec"), standard("#f8f5ec"), standard("#ffffff", { map: labelTexture([symbol], "#fffdf6", "#1e3a8a") }), standard("#f8f5ec"), standard("#f8f5ec"), standard("#f8f5ec")] as unknown as THREE.Material, [index * 0.12 - 0.2, 0.02 + index * 0.012, index * 0.05], [0, index * 0.25 - 0.35, 0]))); return group; },
  "massas-periodica": () => clipboard(["Li 7", "Na 23", "K 39"]),
  propriedades: () => clipboard(["Densidade", "Valência"]),
  tubo: () => { const group = new THREE.Group(); group.add(lathe([[0.01, 0], [0.18, 0.02], [0.2, 0.12], [0.08, 0.3], [0.08, 0.95], [0.35, 1.25], [0.38, 1.35], [0.01, 1.42]], glass("#eaf7ff"))); group.add(part(new THREE.CylinderGeometry(0.012, 0.03, 1.1, 12), standard("#7fe3ff", { emissive: "#3cc8ff", emissiveIntensity: 3, transparent: true, opacity: 0.8 }), [0, 0.8, 0])); group.add(part(new THREE.CircleGeometry(0.34, 40), standard("#9effc2", { emissive: "#38ff8a", emissiveIntensity: 1.4 }), [0, 1.41, 0], [-Math.PI / 2, 0, 0])); group.rotation.z = Math.PI / 2; group.position.set(0.7, 0.4, 0); const holder = new THREE.Group(); holder.add(group); return holder; },
  iman: () => { const group = new THREE.Group(); group.add(part(new THREE.TorusGeometry(0.35, 0.11, 24, 48, Math.PI), standard("#c62828", { roughness: 0.35, metalness: 0.3 }), [0, 0.55, 0], [0, 0, 0])); for (const x of [-0.35, 0.35]) group.add(part(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 24), metal("#c9ced4"), [x, 0.4, 0])); group.rotation.z = Math.PI; group.position.y = 1.05; const holder = new THREE.Group(); holder.add(group); return holder; },
  fonte: () => { const group = new THREE.Group(); group.add(part(new THREE.BoxGeometry(0.9, 0.55, 0.5), standard("#24303d", { roughness: 0.5, metalness: 0.3 }), [0, 0.28, 0])); group.add(part(new THREE.PlaneGeometry(0.5, 0.25), standard("#0b1f12", { map: labelTexture(["⚡ 12 kV"], "#0b1f12", "#5dff9a"), emissive: "#1d5c33", emissiveIntensity: 0.6 }), [0, 0.33, 0.255])); [["#d32f2f", -0.25], ["#111111", 0.25]].forEach(([color, x]) => group.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 20), metal(color as string, 0.4), [x as number, 0.62, 0]))); return group; },
  ouro: () => { const group = new THREE.Group(); group.add(part(new THREE.BoxGeometry(0.06, 0.8, 0.06), metal("#6f7479"), [-0.42, 0.4, 0])); group.add(part(new THREE.BoxGeometry(0.06, 0.8, 0.06), metal("#6f7479"), [0.42, 0.4, 0])); group.add(part(new THREE.BoxGeometry(0.8, 0.6, 0.008), metal("#e2b93b", 0.18), [0, 0.5, 0])); group.add(part(new THREE.BoxGeometry(1, 0.06, 0.3), metal("#6f7479"), [0, 0.03, 0])); return group; },
  alfa: () => { const group = new THREE.Group(); const random = rng(101); const material = standard("#ffb15c", { emissive: "#ff7a1a", emissiveIntensity: 3 }); for (let index = 0; index < 12; index++) group.add(part(new THREE.SphereGeometry(0.05 + random() * 0.03, 16, 16), material, [(random() - 0.5) * 0.9, 0.3 + random() * 0.9, (random() - 0.5) * 0.9])); group.add(part(new THREE.CylinderGeometry(0.18, 0.22, 0.25, 24), metal("#4b5563", 0.4), [0, 0.12, 0])); return group; },
  detector: () => { const group = new THREE.Group(); group.add(part(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 40, 1, true, -1.2, 2.4), standard("#9cf5c0", { emissive: "#2ed47a", emissiveIntensity: 0.5, roughness: 0.6 }), [0, 0.55, 0])); (group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.side = THREE.DoubleSide; group.add(part(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 40), metal("#4b5563", 0.45), [0, 0.04, 0])); return group; },
};
BUILDERS["galho-extra"] = () => branches(13);

function kindFallback(item: EraResource) {
  const seed = hash(item.id);
  switch (item.kind) {
    case "wood": return branches(seed);
    case "plant": return grassTuft(seed);
    case "metal": return ingot("#b87333");
    case "crystal": return crystals("#f1f5f9", 9, seed);
    case "liquid": return flask();
    case "energy": { const group = new THREE.Group(); const flame = smallFlame(1.4); group.add(flame); return group; }
    case "tool": return clipboard([item.name]);
    default: return (() => { const group = new THREE.Group(); group.add(rock(0.45, seed, stone())); return group; })();
  }
}

/** Constrói o modelo do recurso já apoiado no chão (y = 0) e com cerca de 1,2 unidade de largura. */
export function buildResourceModel(item: EraResource) {
  const key = item.id.startsWith("galho-extra-") ? "galho-extra" : item.id;
  const model = (BUILDERS[key] ?? (() => kindFallback(item)))();
  const wrapper = new THREE.Group();
  wrapper.add(model);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const scale = 1.25 / Math.max(size.x, size.y, size.z, 0.01);
  model.scale.setScalar(scale);
  const scaled = new THREE.Box3().setFromObject(model);
  const center = scaled.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -scaled.min.y, -center.z);
  return wrapper;
}

/** Iluminação baseada em imagem gerada localmente, sem baixar HDR externo. */
export function applyStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene, intensity = 0.6) {
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = generator.fromScene(room, 0.04);
  scene.environment = target.texture;
  scene.environmentIntensity = intensity;
  room.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); } });
  generator.dispose();
  return target;
}

const thumbnailCache = new Map<string, string>();
/** Renderiza miniaturas nítidas (fundo transparente) dos mesmos modelos vistos no mundo 3D. */
export function resourceThumbnails(items: EraResource[], size = 256): Record<string, string> {
  const missing = items.filter((item) => !thumbnailCache.has(item.id));
  if (missing.length) {
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1); renderer.setSize(size, size, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const environment = applyStudioEnvironment(renderer, scene, 0.9);
      scene.add(new THREE.HemisphereLight("#ffffff", "#8b7355", 1.2));
      const key = new THREE.DirectionalLight("#fff4e0", 2.4); key.position.set(3, 5, 4); scene.add(key);
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      camera.position.set(1.7, 1.45, 2.15); camera.lookAt(0, 0.58, 0);
      for (const item of missing) {
        const model = buildResourceModel(item);
        model.rotation.y = -0.5;
        scene.add(model);
        renderer.render(scene, camera);
        thumbnailCache.set(item.id, renderer.domElement.toDataURL("image/png"));
        scene.remove(model);
        model.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      }
      environment.dispose();
    } catch {
      return Object.fromEntries(items.flatMap((item) => thumbnailCache.has(item.id) ? [[item.id, thumbnailCache.get(item.id) as string]] : []));
    } finally {
      renderer?.dispose();
      renderer?.forceContextLoss();
    }
  }
  return Object.fromEntries(items.flatMap((item) => thumbnailCache.has(item.id) ? [[item.id, thumbnailCache.get(item.id) as string]] : []));
}
