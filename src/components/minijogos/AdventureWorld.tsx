import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { eraProduct, type ChemistryEra, type EraResource } from "@/lib/chemistryEras";
import { applyStudioEnvironment, buildResourceModel, rockGeometry, surfaceTexture } from "@/game/render/adventureModels";
import { cameraRelativeMovement, isNight, stepSurvival, survivalProtection, type AdventureDirection, type AdventureSurvival } from "@/game/sim/adventureSurvival";
import { makeAdventureAvatar } from "@/game/render/adventureAvatar";
import { BRANCHES_PER_TREE, TREE_HITS, isMineral, miningHits } from "@/lib/adventureProgress";
import type { EraTool } from "@/lib/eraStories";
import { eraExperiment, type ReactionEffect } from "@/lib/eraExperiments";
import { Button } from "@/components/ui/button";

export type { AdventureDirection } from "@/game/sim/adventureSurvival";
export type AdventureAvatar = {
  skin_tone?: string | null;
  hair_color?: string | null;
  outfit?: string | null;
  accessories?: string[] | null;
};
export type AdventureDemonstration = {
  step: number;
  total: number;
  action: string;
  observation: string;
  resourceIds: string[];
  effect: ReactionEffect;
  product: { name: string; icon: string };
  onAdvance: () => void;
};

/** Duração da animação de cada etapa na bancada (pegar, levar e juntar). */
export const BENCH_STEP_SECONDS = 2.4;

function tokenColor(name: string) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/);
  const color = new THREE.Color();
  if (raw.length >= 3) color.setHSL(Number.parseFloat(raw[0]) / 360, Number.parseFloat(raw[1]) / 100, Number.parseFloat(raw[2]) / 100);
  return color;
}
function customColor(value: string | null | undefined, fallback: string) {
  if (value && /^#?[0-9a-f]{6}$/i.test(value)) return new THREE.Color(value.startsWith("#") ? value : `#${value}`);
  return tokenColor(fallback);
}
function mesh(geometry: THREE.BufferGeometry, color: THREE.Color) {
  const item = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}
function labelSprite(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.Sprite();
  context.font = "600 64px system-ui, sans-serif";
  const width = Math.min(1000, context.measureText(text).width + 80);
  context.fillStyle = tokenColor("--world-label-bg").getStyle();
  context.globalAlpha = 0.82;
  context.beginPath(); context.roundRect((1024 - width) / 2, 24, width, 144, 72); context.fill();
  context.globalAlpha = 1;
  context.fillStyle = tokenColor("--world-label").getStyle();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 512, 98, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(4, 0.75, 1);
  return sprite;
}
function resourceMesh(item: EraResource) {
  const group = new THREE.Group();
  const body = buildResourceModel(item);
  group.add(body);
  group.userData.body = body;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.05, 48), new THREE.MeshBasicMaterial({ color: tokenColor("--world-energy"), transparent: true, opacity: 0.55, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; group.add(ring);
  const label = labelSprite(`${item.icon} ${item.name}`);
  label.position.y = 2.1; group.add(label);
  group.userData.resource = item;
  return group;
}
function makeFlame(scale = 1) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.52 * scale, 1.65 * scale, 12),
    new THREE.MeshStandardMaterial({ color: tokenColor("--world-fire"), emissive: tokenColor("--world-fire"), emissiveIntensity: 2, transparent: true, opacity: 0.82, depthWrite: false }),
  );
  outer.position.y = 0.85 * scale;
  group.add(outer);
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(0.27 * scale, 1.05 * scale, 10),
    new THREE.MeshBasicMaterial({ color: tokenColor("--world-fire-core"), transparent: true, opacity: 0.9, depthWrite: false }),
  );
  core.position.set(0.08 * scale, 0.58 * scale, 0.05 * scale);
  group.add(core);
  const light = new THREE.PointLight(tokenColor("--world-fire"), 5 * scale, 15 * scale, 1.7);
  light.position.y = 1.2 * scale;
  group.add(light);
  group.userData.outer = outer;
  group.userData.light = light;
  return group;
}
function makeCampfire() {
  const group = new THREE.Group();
  for (let index = 0; index < 10; index++) {
    const angle = index / 10 * Math.PI * 2;
    const stone = mesh(rockGeometry(0.28, index + 3), tokenColor("--world-rock"));
    (stone.material as THREE.MeshStandardMaterial).map = surfaceTexture("#8d8a83", "#4f4c47");
    stone.position.set(Math.cos(angle) * 1.05, 0.2, Math.sin(angle) * 1.05);
    group.add(stone);
  }
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    const log = mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.6, 16), tokenColor("--world-wood"));
    (log.material as THREE.MeshStandardMaterial).map = surfaceTexture("#6b4a2b", "#2e1d0f", "grain");
    log.rotation.set(Math.PI / 2, 0, angle);
    log.position.y = 0.32;
    group.add(log);
  }
  const flame = makeFlame();
  flame.position.y = 0.3;
  group.add(flame);
  group.userData.flame = flame;
  return group;
}
function makePredator() {
  const group = new THREE.Group();
  const color = tokenColor("--world-predator");
  const body = mesh(new THREE.CapsuleGeometry(0.32, 0.9, 8, 16), color);
  body.rotation.x = Math.PI / 2; body.position.y = 0.85;
  group.add(body);
  const head = mesh(new THREE.SphereGeometry(0.3, 24, 16), color);
  head.position.set(0, 1.08, 0.72);
  group.add(head);
  const snout = mesh(new THREE.ConeGeometry(0.14, 0.36, 16), color);
  snout.rotation.x = Math.PI / 2; snout.position.set(0, 1.02, 1.05);
  group.add(snout);
  for (const x of [-0.2, 0.2]) for (const z of [-0.38, 0.38]) {
    const leg = mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), color);
    leg.position.set(x, 0.33, z);
    group.add(leg);
  }
  for (const x of [-0.14, 0.14]) {
    const ear = mesh(new THREE.ConeGeometry(0.08, 0.24, 12), color);
    ear.position.set(x, 1.38, 0.68);
    group.add(ear);
  }
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: tokenColor("--world-energy") });
  for (const x of [-0.11, 0.11]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMaterial); eye.position.set(x, 1.14, 0.98); group.add(eye); }
  const tail = mesh(new THREE.ConeGeometry(0.09, 0.7, 12), color);
  tail.rotation.x = -2.2; tail.position.set(0, 0.95, -0.85);
  group.add(tail);
  return group;
}
function groundTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const ground = tokenColor("--world-ground"), leaf = tokenColor("--world-leaf"), rock = tokenColor("--world-rock");
    context.fillStyle = ground.getStyle();
    context.fillRect(0, 0, size, size);
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let index = 0; index < 220; index++) {
      context.globalAlpha = 0.08 + random() * 0.12;
      context.fillStyle = (random() > 0.5 ? leaf : ground.clone().offsetHSL(0, 0, 0.08)).getStyle();
      context.beginPath(); context.arc(random() * size, random() * size, 10 + random() * 40, 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 0.5;
    for (let index = 0; index < 5000; index++) {
      context.strokeStyle = (random() > 0.25 ? leaf.clone().offsetHSL(0, 0, random() * 0.15 - 0.05) : rock).getStyle();
      const x = random() * size, y = random() * size;
      context.lineWidth = 1;
      context.beginPath(); context.moveTo(x, y); context.lineTo(x + (random() - 0.5) * 3, y - 2 - random() * 5); context.stroke();
    }
    context.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 10);
  texture.anisotropy = 8;
  return texture;
}
function makeHeldTool(tool: EraTool) {
  const group = new THREE.Group();
  const wood = tokenColor("--world-wood");
  const metal = tokenColor("--world-metal");
  const energy = tokenColor("--world-energy");
  const label = tokenColor("--world-label");
  const handle = (length = 1.25) => {
    const item = mesh(new THREE.CylinderGeometry(0.045, 0.065, length, 10), wood);
    item.position.y = -0.2;
    group.add(item);
    return item;
  };
  if (tool.model === "torch") {
    handle(1.35);
    const flame = makeFlame(0.32);
    flame.position.y = 0.48;
    group.add(flame);
    group.userData.flame = flame;
  } else if (tool.model === "axe" || tool.model === "pick") {
    handle(1.35);
    if (tool.model === "axe") {
      const blade = mesh(new THREE.BoxGeometry(0.55, 0.36, 0.12), metal);
      blade.position.set(0.18, 0.43, 0); blade.rotation.z = -0.18; group.add(blade);
    } else {
      const blade = mesh(new THREE.ConeGeometry(0.11, 1.05, 10), metal);
      blade.rotation.z = Math.PI / 2; blade.position.y = 0.43; group.add(blade);
    }
  } else if (tool.model === "sword") {
    handle(0.55);
    const guard = mesh(new THREE.BoxGeometry(0.58, 0.08, 0.1), metal); guard.position.y = 0.12; group.add(guard);
    const blade = mesh(new THREE.BoxGeometry(0.16, 1.15, 0.07), label); blade.position.y = 0.72; group.add(blade);
    const point = mesh(new THREE.ConeGeometry(0.115, 0.3, 4), label); point.position.y = 1.43; group.add(point);
  } else if (tool.model === "lens") {
    handle(0.65);
    const rim = mesh(new THREE.TorusGeometry(0.32, 0.055, 12, 32), metal); rim.position.y = 0.42; group.add(rim);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshStandardMaterial({ color: energy, transparent: true, opacity: 0.25, side: THREE.DoubleSide })); glass.position.set(0, 0.42, 0.01); group.add(glass);
  } else if (tool.model === "balance") {
    handle(0.9);
    const beam = mesh(new THREE.BoxGeometry(1.1, 0.07, 0.08), metal); beam.position.y = 0.3; group.add(beam);
    for (const x of [-0.45, 0.45]) { const pan = mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.07, 24), label); pan.position.set(x, 0.02, 0); group.add(pan); }
  } else if (tool.model === "cards" || tool.model === "book") {
    for (let index = 0; index < 3; index++) { const card = mesh(new THREE.BoxGeometry(0.55, 0.75, 0.06), index === 1 ? energy : label); card.position.set((index - 1) * 0.1, index * 0.07, index * 0.07); card.rotation.z = (index - 1) * 0.12; group.add(card); }
  } else if (tool.model === "tube") {
    const tube = mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.15, 24, 1, true), metal); tube.rotation.z = Math.PI / 2; group.add(tube);
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), new THREE.MeshBasicMaterial({ color: energy })); ray.rotation.z = Math.PI / 2; group.add(ray);
  } else if (tool.model === "detector") {
    const screen = mesh(new THREE.BoxGeometry(0.75, 0.58, 0.18), metal); group.add(screen);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), new THREE.MeshBasicMaterial({ color: energy })); display.position.z = 0.1; group.add(display);
  } else {
    const bowl = mesh(new THREE.SphereGeometry(0.34, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal); bowl.position.y = 0.15; group.add(bowl);
    const neck = mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.55, 16), label); neck.position.y = 0.5; group.add(neck);
  }
  group.scale.setScalar(0.8);
  return group;
}

function makeAvatar(avatar: AdventureAvatar, eraIndex: number) {
  return makeAdventureAvatar({
    skin: customColor(avatar.skin_tone, "--world-skin"),
    hair: customColor(avatar.hair_color, "--world-hair"),
    outfit: avatar.outfit,
    accessories: avatar.accessories,
  }, eraIndex);
}

function makeReactionEffect(effect: ReactionEffect) {
  const group = new THREE.Group();
  const energy = tokenColor("--world-energy");
  const water = tokenColor("--world-water");
  if (effect === "flame" || effect === "heat") {
    const flame = makeFlame(effect === "flame" ? 0.65 : 0.45);
    group.add(flame);
    return group;
  }
  if (effect === "atoms") {
    const positions: [number, number, number][] = [[-0.35, 0.25, 0], [0.35, 0.25, 0], [0, 0.65, 0]];
    positions.forEach((position, index) => {
      const atom = mesh(new THREE.SphereGeometry(0.19, 24, 18), index === 1 ? water : energy);
      atom.position.set(...position); group.add(atom);
    });
    return group;
  }
  if (effect === "crystals") {
    for (let index = 0; index < 7; index++) {
      const crystal = mesh(new THREE.OctahedronGeometry(0.13 + (index % 3) * 0.04, 1), index % 2 ? energy : water);
      const angle = index / 7 * Math.PI * 2;
      crystal.position.set(Math.cos(angle) * 0.4, 0.2 + (index % 3) * 0.12, Math.sin(angle) * 0.25);
      group.add(crystal);
    }
    return group;
  }
  const count = effect === "beam" ? 12 : 10;
  for (let index = 0; index < count; index++) {
    const particle = mesh(new THREE.SphereGeometry(effect === "beam" ? 0.055 : 0.08, 16, 12), index % 2 ? energy : water);
    particle.userData.index = index;
    particle.userData.effect = effect;
    group.add(particle);
  }
  return group;
}

function emojiSprite(icon: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    context.font = "190px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
    context.textAlign = "center"; context.textBaseline = "middle";
    context.fillText(icon, 128, 140);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(0.9, 0.9, 1);
  return sprite;
}

/** Bancada de frente para o jogador: recursos na bandeja, recipiente no centro e o produto que surge. */
function makeReactionBench(era: ChemistryEra, eraIndex: number, resourceIds: string[], effect: ReactionEffect, product: { name: string; icon: string }) {
  const group = new THREE.Group();
  const woodMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", map: surfaceTexture("#8a5a33", "#3b2412", "grain"), roughness: 0.7 });
  const top = mesh(new THREE.BoxGeometry(2.9, 0.14, 1.05), tokenColor("--world-wood")); top.material = woodMaterial; top.position.y = 0.95; group.add(top);
  for (const x of [-1.3, 1.3]) for (const z of [-0.42, 0.42]) {
    const leg = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 12), tokenColor("--world-wood")); leg.material = woodMaterial; leg.position.set(x, 0.45, z); group.add(leg);
  }
  const vessel = new THREE.Group();
  vessel.position.set(-0.15, 1.02, -0.18);
  if (effect === "flame") {
    for (let index = 0; index < 8; index++) {
      const angle = index / 8 * Math.PI * 2;
      const stone = mesh(rockGeometry(0.09, index + 11), tokenColor("--world-rock"));
      (stone.material as THREE.MeshStandardMaterial).map = surfaceTexture("#8d8a83", "#4f4c47");
      stone.position.set(Math.cos(angle) * 0.3, 0.05, Math.sin(angle) * 0.3); vessel.add(stone);
    }
  } else {
    const glassy = eraIndex >= 4;
    const material = glassy
      ? new THREE.MeshPhysicalMaterial({ color: "#e8f4ff", roughness: 0.05, transmission: 0.9, thickness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: "#ffffff", map: surfaceTexture("#9a5b3a", "#5a321c"), roughness: 0.85, side: THREE.DoubleSide });
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.26, 0.02], [0.34, 0.12], [0.36, 0.3], [0.33, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)), 40), material);
    bowl.castShadow = true; vessel.add(bowl);
  }
  group.add(vessel);
  const models = resourceIds.map((id, index) => {
    const resource = era.resources.find((item) => item.id === id);
    const model = resource ? buildResourceModel(resource) : new THREE.Group();
    model.scale.setScalar(0.3);
    const home = new THREE.Vector3(0.55 + index * 0.33, 1.02, 0.22 - (index % 2) * 0.18);
    model.position.copy(home);
    model.userData.home = home;
    group.add(model);
    return model;
  });
  const productGroup = new THREE.Group();
  const icon = emojiSprite(product.icon); productGroup.add(icon);
  const label = labelSprite(product.name); label.position.y = 0.6; label.scale.set(1.9, 0.36, 1); productGroup.add(label);
  productGroup.position.set(vessel.position.x, 1.85, vessel.position.z);
  productGroup.visible = false;
  group.add(productGroup);
  group.userData = { resourceModels: models, vessel, product: productGroup };
  group.visible = false;
  return group;
}

type Chip = { mesh: THREE.Mesh; velocity: THREE.Vector3; life: number };
type Tree = { group: THREE.Group; hits: number; fallingAt: number | null; gone: boolean };
type Target = { type: "mineral"; object: THREE.Object3D; resource: EraResource } | { type: "tree"; tree: Tree } | null;

const ease = (value: number) => { const t = THREE.MathUtils.clamp(value, 0, 1); return t * t * (3 - 2 * t); };

export default function AdventureWorld({ era, eraIndex, cycle = 0, avatar, direction, paused, onCollect, collectedIds, position, onPosition, survival, onSurvival, activeTool, demonstration, failedMix = false, sooty = false, onReturnToCollection, hasStone = false, onPickStone, onChop }: {
  era: ChemistryEra;
  eraIndex: number;
  cycle?: number;
  avatar: AdventureAvatar;
  direction: AdventureDirection;
  paused: boolean;
  onCollect: (resource: EraResource) => void;
  collectedIds: Set<string>;
  position: AdventureDirection;
  onPosition: (position: AdventureDirection) => void;
  survival: AdventureSurvival;
  onSurvival: (state: AdventureSurvival) => void;
  activeTool: EraTool | null;
  demonstration: AdventureDemonstration | null;
  failedMix?: boolean;
  sooty?: boolean;
  onReturnToCollection?: () => void;
  hasStone?: boolean;
  onPickStone?: () => void;
  onChop?: (branches: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const demonstrationRef = useRef(demonstration);
  const failureRef = useRef(failedMix);
  const sootRef = useRef(sooty);
  failureRef.current = failedMix; sootRef.current = sooty;
  demonstrationRef.current = demonstration;
  const directionRef = useRef(direction);
  const pausedRef = useRef(paused);
  const collectRef = useRef(onCollect);
  const savedRef = useRef({ collectedIds, position, eraId: era.id });
  const positionRef = useRef(onPosition);
  const survivalRef = useRef(onSurvival);
  const simRef = useRef({ ...survival });
  const hasStoneRef = useRef(hasStone);
  const cycleRef = useRef(cycle);
  const pickStoneRef = useRef(onPickStone);
  const chopRef = useRef(onChop);
  const actionRef = useRef<() => void>(() => {});
  const [prompt, setPrompt] = useState<string | null>(null);
  const [stepReady, setStepReady] = useState(true);
  savedRef.current = { collectedIds, position, eraId: era.id }; positionRef.current = onPosition;
  directionRef.current = direction; pausedRef.current = paused; collectRef.current = onCollect; survivalRef.current = onSurvival;
  hasStoneRef.current = hasStone; cycleRef.current = cycle; pickStoneRef.current = onPickStone; chopRef.current = onChop;
  useEffect(() => { simRef.current = { ...survival }; }, [survival.revision]);
  const demoStep = demonstration ? demonstration.step : -1;
  const demoLast = demonstration ? demonstration.step + 1 >= demonstration.total : false;
  useEffect(() => {
    if (demoStep < 0) return;
    setStepReady(false);
    const timer = window.setTimeout(() => setStepReady(true), (demoLast ? BENCH_STEP_SECONDS + 1.6 : BENCH_STEP_SECONDS) * 1000);
    return () => window.clearTimeout(timer);
  }, [demoStep, demoLast]);

  useEffect(() => {
    if (!host.current) return;
    const container = host.current;
    const scene = new THREE.Scene();
    const sky = tokenColor("--world-sky");
    scene.background = sky;
    scene.fog = new THREE.Fog(sky, 28, 70);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    camera.position.set(7, 6, 9);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.25, 2.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.setAttribute("aria-label", `Mundo 3D: ${era.name}`);
    // O tamanho de exibição segue o contêiner; sem isso o quadro ampliado cobre os controles abaixo.
    Object.assign(renderer.domElement.style, { display: "block", width: "100%", height: "100%" });
    container.appendChild(renderer.domElement);
    const environment = applyStudioEnvironment(renderer, scene, 0.45);
    const hemisphere = new THREE.HemisphereLight(sky, tokenColor("--world-ground"), 1.3);
    scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(tokenColor("--world-label"), 2.5);
    sun.position.set(8, 15, 6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 50 });
    scene.add(sun, sun.target);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-label").multiplyScalar(0.62), map: groundTexture(), roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMaterial);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const daySky = tokenColor("--world-sky");
    const nightSky = tokenColor("--world-night-sky");
    let nightBlend = 0;

    const trees: Tree[] = [];
    for (let index = 0; index < 26; index++) {
      const angle = index * 2.399;
      const radius = 12 + (index % 5) * 2.6;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (eraIndex < 8 && index % 3 !== 0) {
        const tree = new THREE.Group();
        tree.position.set(x, 0, z);
        const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.2, 14), tokenColor("--world-label"));
        (trunk.material as THREE.MeshStandardMaterial).map = surfaceTexture("#6b4a2b", "#2e1d0f", "grain");
        trunk.position.y = 1.1; tree.add(trunk);
        const leafColor = tokenColor("--world-leaf");
        [[0, 2.7, 0, 1.15], [0.55, 2.35, 0.2, 0.8], [-0.5, 2.4, -0.25, 0.85], [0.1, 3.35, -0.1, 0.75]].forEach(([dx, y, dz, size], part) => {
          const crown = mesh(rockGeometry(size, index * 7 + part, 0.9), leafColor.clone().offsetHSL(0, 0, (part % 2) * 0.04));
          (crown.material as THREE.MeshStandardMaterial).map = surfaceTexture("#4c7a3a", "#23411c");
          crown.position.set(dx, y, dz); tree.add(crown);
        });
        tree.rotation.y = angle;
        scene.add(tree);
        trees.push({ group: tree, hits: 0, fallingAt: null, gone: false });
      } else {
        const rock = mesh(rockGeometry(0.7 + (index % 3) * 0.25, index + 40), tokenColor("--world-label"));
        (rock.material as THREE.MeshStandardMaterial).map = surfaceTexture("#8d8a83", "#4f4c47");
        rock.position.set(x, 0.4, z); rock.rotation.set(0, angle, 0); scene.add(rock);
      }
    }

    const collected = new Set(savedRef.current.collectedIds);
    const resources = era.resources.map((item, index) => {
      const object = resourceMesh(item);
      object.position.set([-6, 6, 0][index], 0, [-4, -5, 7][index]);
      object.userData.resource = item;
      object.userData.hits = 0;
      if (!collected.has(item.id)) scene.add(object);
      return object;
    });
    const branches = Array.from({ length: 8 }, (_, index) => {
      const id = `galho-extra-${era.id}-${index}`;
      const object = resourceMesh({ id, name: "Galho para o fogo", icon: "🪵", kind: "wood" });
      const angle = index / 8 * Math.PI * 2 + 0.4;
      object.position.set(Math.cos(angle) * (10 + index % 3), 0, Math.sin(angle) * (10 + index % 3));
      object.scale.setScalar(0.65);
      if (!collected.has(id)) scene.add(object);
      return object;
    });
    const pickups = [...resources, ...branches];
    let stonePickup: THREE.Group | null = null;
    if (!hasStoneRef.current) {
      stonePickup = resourceMesh({ id: "pedra-mao", name: "Pedra de mão", icon: "✋", kind: "stone" });
      stonePickup.position.set(2.6, 0, -1.8);
      stonePickup.scale.setScalar(0.75);
      scene.add(stonePickup);
    }
    const campfire = makeCampfire();
    campfire.position.set(0, 0, 2.5);
    scene.add(campfire);
    const player = makeAvatar(avatar, eraIndex); scene.add(player);
    // Sujeira de desenho animado, sem ferimentos: manchas nas bochechas e testa.
    const soot = new THREE.Group();
    const sootMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-predator"), roughness: 1 });
    [[-0.15, 2.38, 0.287], [0.14, 2.38, 0.287], [0.04, 2.57, 0.295], [-0.04, 2.32, 0.297]].forEach(([x, y, z], index) => {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), sootMaterial);
      spot.position.set(x, y, z); spot.scale.set(1.3, index % 2 ? 0.6 : 0.85, 0.22); soot.add(spot);
    });
    player.add(soot);
    player.position.set(savedRef.current.position.x, 0, savedRef.current.position.z);
    const limbs = player.userData.limbs as THREE.Object3D[];
    const hands = player.userData.hands as THREE.Object3D[];
    const experiment = eraExperiment(era);
    const reactionBench = makeReactionBench(era, eraIndex, experiment.steps.map((entry) => entry.resourceId), experiment.effect, eraProduct(era));
    const vessel = reactionBench.userData.vessel as THREE.Group;
    const productGroup = reactionBench.userData.product as THREE.Group;
    const reactionEffect = makeReactionEffect(experiment.effect);
    reactionEffect.position.set(vessel.position.x, 1.25, vessel.position.z);
    reactionEffect.visible = false;
    reactionBench.add(reactionEffect);
    scene.add(reactionBench);
    const comicBurst = new THREE.Group();
    for (let index = 0; index < 16; index++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: tokenColor(index < 6 ? "--world-fire" : "--world-rock"), transparent: true, opacity: 0.85, roughness: 1 }));
      comicBurst.add(puff);
    }
    reactionBench.add(comicBurst);
    const pop = labelSprite("PUF! 😵‍💫"); pop.position.set(0, 2.6, 0); pop.scale.set(1.8, 0.4, 1); reactionBench.add(pop);
    const heldTool = activeTool ? makeHeldTool(activeTool) : null;
    if (heldTool) {
      heldTool.position.set(0, -0.02, 0.05);
      heldTool.rotation.x = Math.PI / 2.3;
      heldTool.scale.multiplyScalar(0.9);
      hands[1].add(heldTool);
    } else if (hasStoneRef.current) {
      const handStone = mesh(rockGeometry(0.11, 5), tokenColor("--world-rock"));
      (handStone.material as THREE.MeshStandardMaterial).map = surfaceTexture("#7d7a73", "#3f3c37");
      handStone.position.set(0, -0.06, 0.06);
      hands[1].add(handStone);
    }
    const predators = [makePredator(), makePredator()];
    predators.forEach((predator) => scene.add(predator));
    const chips: Chip[] = [];
    const chipMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-rock"), roughness: 0.9 });
    const chipGeometry = new THREE.BoxGeometry(0.07, 0.07, 0.07);
    const leafChip = new THREE.MeshStandardMaterial({ color: tokenColor("--world-leaf"), roughness: 0.9 });
    let swingStart = -10;
    let shakeTarget: THREE.Object3D | null = null;
    let shakeStart = -10;
    let currentTarget: Target = null;
    let lastPrompt: string | null = null;
    const clock = new THREE.Clock();

    const spawnChips = (origin: THREE.Vector3, material: THREE.Material) => {
      for (let index = 0; index < 7; index++) {
        const chip = new THREE.Mesh(chipGeometry, material);
        chip.position.copy(origin);
        scene.add(chip);
        chips.push({ mesh: chip, velocity: new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3), life: 0.7 });
      }
    };
    const act = () => {
      if (pausedRef.current || demonstrationRef.current) return;
      const now = clock.elapsedTime;
      if (now - swingStart < 0.4) return;
      const target = currentTarget;
      if (!target) return;
      const point = target.type === "mineral" ? target.object.position : target.tree.group.position;
      player.rotation.y = Math.atan2(point.x - player.position.x, point.z - player.position.z);
      if (target.type === "mineral") {
        const tool = activeTool?.model === "pick" ? "pick" : hasStoneRef.current ? "stone" : null;
        if (!tool) return;
        swingStart = now; shakeTarget = target.object; shakeStart = now;
        target.object.userData.hits = (target.object.userData.hits as number) + 1;
        spawnChips(target.object.position.clone().setY(0.6), chipMaterial);
        if (target.object.userData.hits >= miningHits(tool, cycleRef.current)) {
          collected.add(target.resource.id); scene.remove(target.object); collectRef.current(target.resource);
          currentTarget = null;
        }
        return;
      }
      if (activeTool?.model !== "axe") return;
      swingStart = now; shakeTarget = target.tree.group; shakeStart = now;
      target.tree.hits += 1;
      spawnChips(target.tree.group.position.clone().setY(1.2), leafChip);
      if (target.tree.hits >= TREE_HITS) {
        target.tree.fallingAt = now;
        currentTarget = null;
        chopRef.current?.(BRANCHES_PER_TREE);
      }
    };
    actionRef.current = act;

    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
      if ((event.code === "KeyE" || event.code === "Space") && !event.repeat) act();
      keys.add(event.code);
    };
    const up = (event: KeyboardEvent) => keys.delete(event.code);
    const blur = () => keys.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    const resize = () => {
      const width = container.clientWidth || 800, height = container.clientHeight || 500;
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(container); resize();
    let frame = 0;
    let lastPositionSave = 0;
    let lastStep = -1;
    let stepStart = 0;
    let failureStart: number | null = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const handWorld = new THREE.Vector3();
    const debugWindow = window as typeof window & { __adventure?: {
      readonly state: AdventureSurvival & { player: AdventureDirection; collected: string[]; prompt: string | null; treesDown: number };
      setTime: (seconds: number) => void;
      moveTo: (x: number, z: number) => void;
      sim: (seconds: number) => void;
      act: () => void;
      trees: () => AdventureDirection[];
      minerals: () => (AdventureDirection & { id: string })[];
      pickups: () => (AdventureDirection & { id: string })[];
      stone: () => AdventureDirection | null;
    } };
    if (import.meta.env.DEV) debugWindow.__adventure = {
      get state() { return { ...simRef.current, player: { x: player.position.x, z: player.position.z }, collected: [...collected], prompt: lastPrompt, treesDown: trees.filter((tree) => tree.fallingAt !== null).length }; },
      setTime(seconds) { simRef.current.worldTime = seconds; },
      moveTo(x, z) { player.position.set(x, 0, z); },
      sim(seconds) { for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) simRef.current = stepSurvival(simRef.current, 1 / 60); },
      act,
      trees: () => trees.filter((tree) => tree.fallingAt === null).map((tree) => ({ x: tree.group.position.x, z: tree.group.position.z })),
      minerals: () => resources.filter((object) => !collected.has((object.userData.resource as EraResource).id) && isMineral((object.userData.resource as EraResource).kind)).map((object) => ({ id: (object.userData.resource as EraResource).id, x: object.position.x, z: object.position.z })),
      pickups: () => resources.filter((object) => !collected.has((object.userData.resource as EraResource).id)).map((object) => ({ id: (object.userData.resource as EraResource).id, x: object.position.x, z: object.position.z })),
      stone: () => stonePickup ? { x: stonePickup.position.x, z: stonePickup.position.z } : null,
    };
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const demo = demonstrationRef.current;
      const failed = failureRef.current;
      if (failed && failureStart === null) failureStart = elapsed;
      if (!failed) failureStart = null;
      const failureTime = failureStart === null ? 0 : elapsed - failureStart;
      soot.visible = sootRef.current && (!failed || failureTime > 0.7);
      comicBurst.visible = failed && failureTime > 0.4 && failureTime < 3;
      pop.visible = failed && failureTime > 0.7 && failureTime < 4.5;
      comicBurst.children.forEach((puff, index) => {
        const t = Math.max(0, failureTime - 0.4);
        const angle = index * 2.399;
        const spread = reducedMotion ? 0.45 : Math.min(t, 1.8);
        puff.position.set(vessel.position.x + Math.cos(angle) * spread * 0.7, 1.3 + t * 0.55 + Math.sin(angle) * spread * 0.25, vessel.position.z + Math.sin(angle) * spread * 0.5);
        puff.scale.setScalar(1 + t * (index < 6 ? 0.4 : 1.8));
        (puff as THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>).material.opacity = Math.max(0, 0.85 - t * 0.3);
      });
      let promptText: string | null = null;
      if (!pausedRef.current) {
        simRef.current = stepSurvival(simRef.current, delta);
        const input = {
          x: directionRef.current.x + (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0),
          z: directionRef.current.z + (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0),
        };
        const cameraForward = new THREE.Vector3();
        camera.getWorldDirection(cameraForward);
        const movement = cameraRelativeMovement(input, { x: cameraForward.x, z: cameraForward.z });
        const moving = Math.hypot(movement.x, movement.z) > 0.01;
        if (moving) {
          player.position.x = THREE.MathUtils.clamp(player.position.x + movement.x * delta * 5, -25, 25);
          player.position.z = THREE.MathUtils.clamp(player.position.z + movement.z * delta * 5, -25, 25);
          player.rotation.y = Math.atan2(movement.x, movement.z);
        }
        limbs.forEach((limb, index) => { limb.rotation.x = moving ? Math.sin(elapsed * 10 + index * Math.PI) * 0.55 : Math.sin(elapsed * 1.6 + index) * 0.03; limb.rotation.z = 0; });
        // Golpe com a pedra, a picareta ou o machado.
        const swing = (elapsed - swingStart) / 0.35;
        if (swing >= 0 && swing < 1) limbs[1].rotation.x = -2.5 + ease(swing) * 2.9;
        if (shakeTarget) {
          const body = (shakeTarget.userData.body as THREE.Object3D | undefined) ?? shakeTarget.children[0];
          const shaking = elapsed - shakeStart < 0.25;
          if (body) body.position.x = shaking ? Math.sin((elapsed - shakeStart) * 80) * 0.06 : 0;
          if (!shaking) shakeTarget = null;
        }
        if (stonePickup && stonePickup.position.distanceTo(player.position) < 2.2) {
          scene.remove(stonePickup); stonePickup = null;
          pickStoneRef.current?.();
        }
        currentTarget = null;
        let nearest = Infinity;
        for (const object of pickups) {
          const resource = object.userData.resource as EraResource;
          if (collected.has(resource.id)) continue;
          (object.userData.body as THREE.Object3D).rotation.y += delta * 0.6;
          const distance = object.position.distanceTo(player.position);
          if (isMineral(resource.kind)) {
            if (distance < 2.6 && distance < nearest) { nearest = distance; currentTarget = { type: "mineral", object, resource }; }
            continue;
          }
          if (distance < 2.3) { collected.add(resource.id); scene.remove(object); collectRef.current(resource); }
        }
        for (const tree of trees) {
          if (tree.fallingAt !== null) continue;
          const distance = Math.hypot(tree.group.position.x - player.position.x, tree.group.position.z - player.position.z);
          if (distance < 2.4 && distance < nearest) { nearest = distance; currentTarget = { type: "tree", tree }; }
        }
        if (currentTarget?.type === "mineral") {
          const tool = activeTool?.model === "pick" ? "pick" : hasStoneRef.current ? "stone" : null;
          const total = tool ? miningHits(tool, cycleRef.current) : 0;
          promptText = tool
            ? `${tool === "pick" ? "⛏️" : "🪨"} Aperte E ou toque em Golpear para garimpar ${currentTarget.resource.name} (${currentTarget.object.userData.hits}/${total})`
            : "✋ Você precisa de uma pedra para garimpar. Pegue a Pedra de mão perto da fogueira.";
        } else if (currentTarget?.type === "tree") {
          promptText = activeTool?.model === "axe"
            ? `🪓 Aperte E ou toque em Golpear para cortar a árvore (${currentTarget.tree.hits}/${TREE_HITS})`
            : "🌳 Para cortar árvores, monte e equipe o machado de cobre.";
        }
        const protection = survivalProtection(simRef.current, player.position.distanceTo(campfire.position));
        simRef.current.warm = protection.warm;
        simRef.current.predatorThreat = protection.predatorThreat;
        if (elapsed - lastPositionSave >= 0.5) {
          positionRef.current({ x: player.position.x, z: player.position.z });
          survivalRef.current({ ...simRef.current });
          lastPositionSave = elapsed;
        }
      }
      if (promptText !== lastPrompt) { lastPrompt = promptText; setPrompt(promptText); }
      for (const tree of trees) {
        if (tree.fallingAt === null || tree.gone) continue;
        const fall = (elapsed - tree.fallingAt) / 1.1;
        tree.group.rotation.z = ease(fall) * (Math.PI / 2 - 0.1);
        if (fall > 2.2) { tree.gone = true; scene.remove(tree.group); }
      }
      for (let index = chips.length - 1; index >= 0; index--) {
        const chip = chips[index];
        chip.life -= delta;
        chip.velocity.y -= 9.8 * delta;
        chip.mesh.position.addScaledVector(chip.velocity, delta);
        if (chip.life <= 0 || chip.mesh.position.y < 0) { scene.remove(chip.mesh); chips.splice(index, 1); }
      }

      reactionBench.visible = !!demo || failed;
      if (failed) {
        player.rotation.y = 0;
        reactionBench.position.set(player.position.x, 0, player.position.z + 1.25);
        const flinch = reducedMotion ? 0 : Math.sin(Math.min(failureTime, 1.5) * Math.PI) * 0.16;
        player.rotation.z = failureTime < 1.5 ? flinch : 0;
        limbs[0].rotation.set(failureTime > 0.7 ? -2 : -0.8, 0, -0.35);
        limbs[1].rotation.set(failureTime > 0.7 ? -2 : -1.1, 0, 0.35);
        reactionEffect.visible = false; productGroup.visible = false;
      } else player.rotation.z = 0;
      if (demo) {
        if (demo.step !== lastStep) { lastStep = demo.step; stepStart = elapsed; }
        const t = elapsed - stepStart;
        const last = demo.step === demo.total - 1;
        player.rotation.y = 0;
        reactionBench.position.set(player.position.x, 0, player.position.z + 1.25);
        reactionBench.updateMatrixWorld(true);
        // Braço direito: alcança a bandeja, leva o recurso e o deposita no recipiente.
        const right = limbs[1], left = limbs[0];
        left.rotation.set(-0.7 + Math.sin(elapsed * 2) * 0.04, 0, 0.15);
        if (t < 0.8) right.rotation.set(-0.3 - ease(t / 0.8) * 0.8, 0, ease(t / 0.8) * 0.55);
        else if (t < 1.6) right.rotation.set(-1.1, 0, 0.55 - ease((t - 0.8) / 0.8) * 0.85);
        else if (t < 2.2) right.rotation.set(-1.1 + ease((t - 1.6) / 0.6) * 0.3, 0, -0.3);
        else if (last && t > 3) { right.rotation.set(-2.6, 0, -0.2); left.rotation.set(-2.6, 0, 0.2); }
        else right.rotation.set(-0.8, 0, -0.3 + Math.sin(elapsed * 6) * 0.15);
        limbs[2].rotation.set(0, 0, 0); limbs[3].rotation.set(0, 0, 0);
        player.updateMatrixWorld(true);
        hands[1].getWorldPosition(handWorld);
        reactionBench.worldToLocal(handWorld);
        handWorld.y -= 0.1;
        const bowl = vessel.position.clone().add(new THREE.Vector3(0, 0.12, 0));
        const above = bowl.clone().add(new THREE.Vector3(0, 0.5, 0));
        const models = reactionBench.userData.resourceModels as THREE.Object3D[];
        models.forEach((model, index) => {
          const home = model.userData.home as THREE.Vector3;
          model.visible = true;
          if (index > demo.step) { model.position.copy(home); model.scale.setScalar(0.3); return; }
          const settled = bowl.clone().add(new THREE.Vector3((index - 1) * 0.09, 0.02 * index, 0));
          if (index < demo.step || t >= 2.2) {
            model.position.copy(settled);
            model.rotation.y += delta * 1.2;
            const shrink = last && t > 2.4 ? 1 - ease((t - 2.4) / 1.0) : 1;
            model.scale.setScalar(0.17 * shrink + 0.0001);
            return;
          }
          if (t < 0.8) { model.position.lerpVectors(home, handWorld, ease(t / 0.8)); model.scale.setScalar(0.3); }
          else if (t < 1.6) { const p = ease((t - 0.8) / 0.8); model.position.lerpVectors(handWorld, above, p); model.position.y += Math.sin(p * Math.PI) * 0.25; }
          else { const p = ease((t - 1.6) / 0.6); model.position.lerpVectors(above, settled, p); model.scale.setScalar(0.3 - p * 0.13); }
          model.rotation.y += delta * 2;
        });
        reactionEffect.visible = last && t >= 2.2;
        productGroup.visible = last && t >= 3;
        if (productGroup.visible) {
          const grow = ease((t - 3) / 0.8);
          productGroup.scale.setScalar(0.2 + grow * 0.8);
          productGroup.position.y = 1.75 + Math.sin(elapsed * 2) * 0.05;
        }
        reactionEffect.rotation.y = Math.sin(elapsed * 1.8) * 0.25;
        reactionEffect.children.forEach((particle, index) => {
          const effect = particle.userData.effect as ReactionEffect | undefined;
          if (effect === "beam") {
            particle.position.set((index / 11 - 0.5) * 1.8, 0.35 + Math.sin(elapsed * 7 + index) * 0.12, 0);
          } else if (effect) {
            const angle = index / 10 * Math.PI * 2 + elapsed * (effect === "mix" ? 2 : 0.35);
            const radius = effect === "mix" ? 0.42 : 0.3;
            particle.position.set(Math.cos(angle) * radius, 0.18 + ((elapsed * 0.35 + index * 0.13) % 1) * 0.9, Math.sin(angle) * radius);
          }
        });
      } else {
        lastStep = -1;
      }
      const night = isNight(simRef.current.worldTime);
      nightBlend = THREE.MathUtils.damp(nightBlend, night ? 1 : 0, 2, delta);
      sky.copy(daySky).lerp(nightSky, nightBlend);
      scene.fog?.color.copy(sky);
      if (scene.fog instanceof THREE.Fog) scene.fog.far = night ? 40 : 70;
      hemisphere.intensity = THREE.MathUtils.lerp(1.3, 0.4, nightBlend);
      sun.intensity = THREE.MathUtils.lerp(2.5, 0.18, nightBlend);
      campfire.visible = eraIndex === 0 || simRef.current.fireDiscovered;
      const flame = campfire.userData.flame as THREE.Group;
      flame.visible = simRef.current.fireDiscovered && simRef.current.fireFuel > 0;
      const outer = flame.userData.outer as THREE.Mesh;
      outer.scale.set(1 + Math.sin(elapsed * 13) * 0.08, 1 + Math.sin(elapsed * 17) * 0.12, 1);
      (flame.userData.light as THREE.PointLight).intensity = 4.5 + Math.sin(elapsed * 19) * 0.7;
      const torchFlame = heldTool?.userData.flame as THREE.Group | undefined;
      if (torchFlame) {
        torchFlame.visible = simRef.current.torchLit && simRef.current.torchFuel > 0;
        (torchFlame.userData.outer as THREE.Mesh).scale.y = 1 + Math.sin(elapsed * 16) * 0.12;
      }
      predators.forEach((predator, index) => {
        predator.visible = night && eraIndex < 4;
        if (!predator.visible) return;
        const angle = elapsed * 0.12 + index * Math.PI;
        const radius = simRef.current.predatorThreat && activeTool?.model !== "sword" ? 4.5 : 13;
        predator.position.set(player.position.x + Math.cos(angle) * radius, 0, player.position.z + Math.sin(angle) * radius);
        predator.lookAt(player.position.x, 0.8, player.position.z);
      });
      const desired = demo || failed
        ? new THREE.Vector3(player.position.x + 2.2, 2.8, player.position.z + 4.6)
        : new THREE.Vector3(player.position.x + 7, 5.5, player.position.z + 8);
      camera.position.lerp(desired, 1 - Math.exp(-4 * delta));
      if (demo || failed) camera.lookAt(player.position.x + 0.15, 1.4, player.position.z + 0.7);
      else camera.lookAt(player.position.x, 1.35, player.position.z);
      renderer.render(scene, camera);
      container.dataset.sceneReady = "1";
    };
    animate();
    return () => {
      if (savedRef.current.eraId === era.id) positionRef.current({ x: player.position.x, z: player.position.z });
      survivalRef.current({ ...simRef.current });
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur);
      actionRef.current = () => {};
      if (debugWindow.__adventure) delete debugWindow.__adventure;
      chips.forEach((chip) => scene.remove(chip.mesh));
      chipGeometry.dispose(); chipMaterial.dispose(); leafChip.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => { if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose(); material.dispose(); }); }
      });
      environment.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [era, eraIndex, avatar, activeTool, hasStone]);

  return <div className="w-full overflow-hidden rounded-lg border border-border bg-secondary">
    <div className="relative h-[360px] w-full sm:h-[520px]">
    <div ref={host} className="h-full w-full" />
    {!demonstration && !failedMix && prompt && <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/95 p-3 shadow-lg backdrop-blur sm:left-auto sm:max-w-md" role="status" aria-label="Ação disponível">
      <p className="flex-1 text-sm font-semibold text-foreground">{prompt}</p>
      <Button size="sm" onClick={() => actionRef.current()}>Golpear</Button>
    </div>}
    </div>
    {failedMix && <section role="status" aria-label="Mistura engraçada" className="flex flex-wrap items-center gap-3 border-t border-border bg-background px-4 py-3"><p className="min-w-0 flex-1 text-sm font-bold text-foreground">💥 Puf! A mistura saiu do controle… e o rosto ganhou uma pintura de fuligem! Recolha o recurso e use a pista para tentar de novo.</p><Button onClick={onReturnToCollection}>Voltar à coleta</Button></section>}
    {demonstration && <section className="space-y-2 border-t border-primary/40 bg-background p-4" aria-label="Demonstração da reação">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-primary">ETAPA {demonstration.step + 1} DE {demonstration.total}</span><span className="text-xs text-muted-foreground">Seu personagem pega o recurso e o junta na bancada</span></div>
      <h3 className="font-black text-foreground">{demonstration.action}</h3>
      <p className="text-sm text-muted-foreground">{demonstration.observation}</p>
      {demonstration.step + 1 >= demonstration.total && stepReady && <p className="text-sm font-bold text-primary">Resultado: {demonstration.product.icon} {demonstration.product.name}</p>}
      <div className="flex gap-1" aria-hidden>{Array.from({ length: demonstration.total }, (_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= demonstration.step ? "bg-primary" : "bg-muted"}`} />)}</div>
      <Button className="w-full" disabled={!stepReady} onClick={demonstration.onAdvance}>{!stepReady ? "Observe o personagem…" : demonstration.step + 1 >= demonstration.total ? "Ver resultado e responder" : "Realizar próxima etapa"}</Button>
    </section>}
  </div>;
}
