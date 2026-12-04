import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { ChemistryEra, EraResource } from "@/lib/chemistryEras";
import { applyStudioEnvironment, buildResourceModel, rockGeometry, surfaceTexture } from "@/game/render/adventureModels";
import { cameraRelativeMovement, isNight, stepSurvival, survivalProtection, type AdventureDirection, type AdventureSurvival } from "@/game/sim/adventureSurvival";
import { historicalOutfit } from "@/lib/adventureOutfits";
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
  onAdvance: () => void;
};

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
  const group = new THREE.Group();
  const skin = customColor(avatar.skin_tone, "--world-skin");
  const hair = customColor(avatar.hair_color, "--world-hair");
  const costume = historicalOutfit(eraIndex);
  const clothing = tokenColor(avatar.outfit === "outfit_heroi" ? "--world-fire" : avatar.outfit === "outfit_futurista" ? "--world-water" : costume.kind === "hide" ? "--world-wood" : costume.kind === "armor" ? "--world-metal" : "--primary");
  group.userData.costume = costume.kind;
  const torso = mesh(new THREE.CapsuleGeometry(0.36, 0.55, 12, 32), clothing); torso.position.y = 1.55; torso.scale.z = 0.7; group.add(torso);
  (torso.material as THREE.MeshStandardMaterial).roughness = 0.62;
  const collar = mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 32), tokenColor("--world-label")); collar.rotation.x = Math.PI / 2; collar.position.set(0, 2, 0); collar.scale.z = 0.7; group.add(collar);
  const neck = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 16), skin); neck.position.y = 2.1; group.add(neck);
  const head = mesh(new THREE.SphereGeometry(0.34, 48, 32), skin); head.position.y = 2.45; head.scale.set(0.92, 1.05, 0.95); group.add(head);
  (head.material as THREE.MeshStandardMaterial).roughness = 0.58;
  for (const x of [-0.32, 0.32]) { const ear = mesh(new THREE.SphereGeometry(0.075, 20, 16), skin); ear.scale.set(0.55, 1, 0.5); ear.position.set(x, 2.44, 0); group.add(ear); }
  const hairTop = mesh(new THREE.SphereGeometry(0.36, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairTop.position.set(0, 2.5, -0.02); group.add(hairTop);
  for (let index = 0; index < 5; index++) { const lock = mesh(new THREE.CapsuleGeometry(0.055, 0.2, 6, 12), hair); lock.position.set((index - 2) * 0.11, 2.54 - Math.abs(index - 2) * 0.025, 0.27); lock.rotation.z = (index - 2) * -0.12; group.add(lock); }
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-label-bg"), roughness: 0.2 });
  const irisMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-label"), roughness: 0.15 });
  for (const x of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 24, 16), eyeMaterial); eye.scale.set(1, 0.72, 0.38); eye.position.set(x, 2.48, 0.3); group.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 12), irisMaterial); pupil.position.set(x, 2.48, 0.34); group.add(pupil);
    const brow = mesh(new THREE.BoxGeometry(0.12, 0.022, 0.025), hair); brow.position.set(x, 2.59, 0.3); brow.rotation.z = x < 0 ? -0.08 : 0.08; group.add(brow);
  }
  const nose = mesh(new THREE.SphereGeometry(0.052, 20, 16), skin); nose.scale.set(0.65, 1, 0.85); nose.position.set(0, 2.4, 0.34); group.add(nose);
  const mouth = mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 24, Math.PI), tokenColor("--world-label")); mouth.position.set(0, 2.31, 0.3); mouth.rotation.z = Math.PI; group.add(mouth);
  const limbs: THREE.Object3D[] = [];
  for (const x of [-0.5, 0.5]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 1.95, 0);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.12, 0.26, 8, 20), clothing); sleeve.position.y = -0.2; pivot.add(sleeve);
    const arm = mesh(new THREE.CapsuleGeometry(0.095, 0.42, 8, 20), skin); arm.position.y = -0.56; pivot.add(arm);
    const hand = mesh(new THREE.SphereGeometry(0.12, 24, 16), skin); hand.scale.set(0.8, 1.05, 0.65); hand.position.y = -0.86; pivot.add(hand);
    if (avatar.accessories?.includes("acc_luvas")) { const glove = mesh(new THREE.SphereGeometry(0.12, 16, 12), tokenColor("--world-label")); glove.position.y = -0.82; pivot.add(glove); }
    group.add(pivot); limbs.push(pivot);
  }
  for (const x of [-0.2, 0.2]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 1.0, 0);
    const leg = mesh(new THREE.CapsuleGeometry(0.13, 0.62, 8, 20), clothing); leg.position.y = -0.48; pivot.add(leg);
    const shoe = mesh(new THREE.CapsuleGeometry(0.12, 0.2, 8, 20), tokenColor("--world-label-bg")); shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.92, 0.09); pivot.add(shoe);
    const sole = mesh(new THREE.BoxGeometry(0.23, 0.045, 0.36), tokenColor("--world-label")); sole.position.set(0, -1.0, 0.09); pivot.add(sole);
    group.add(pivot); limbs.push(pivot);
  }
  if (["hide", "tunic", "robe", "labcoat"].includes(costume.kind)) {
    const length = costume.kind === "robe" ? 1.5 : costume.kind === "hide" ? 0.55 : 1.05;
    const coat = mesh(new THREE.CylinderGeometry(0.39, 0.57, length, costume.kind === "hide" ? 8 : 24, 1, true), costume.kind === "labcoat" ? tokenColor("--world-label") : clothing);
    coat.position.set(0, costume.kind === "robe" ? 1.0 : 1.3, 0); coat.scale.z = 0.75; group.add(coat);
  }
  if (costume.kind === "armor") {
    const plate = mesh(new THREE.SphereGeometry(0.4, 24, 16), tokenColor("--world-metal")); plate.scale.set(1, 1.3, 0.45); plate.position.set(0, 1.65, 0.18); group.add(plate);
    for (const x of [-0.43, 0.43]) { const shoulder = mesh(new THREE.SphereGeometry(0.2, 16, 12), tokenColor("--world-metal")); shoulder.position.set(x, 1.96, 0); group.add(shoulder); }
  }
  if (costume.kind === "waistcoat") {
    const vest = mesh(new THREE.BoxGeometry(0.5, 0.65, 0.13), tokenColor("--world-label")); vest.position.set(0, 1.62, 0.27); group.add(vest);
    for (const y of [1.45, 1.65, 1.85]) { const button = mesh(new THREE.SphereGeometry(0.025, 8, 8), tokenColor("--world-metal")); button.position.set(0, y, 0.35); group.add(button); }
  }
  if (costume.kind === "robe" && eraIndex === 6) {
    const hood = mesh(new THREE.ConeGeometry(0.4, 0.8, 24), clothing); hood.position.set(0, 2.9, -0.05); group.add(hood);
  }
  if (avatar.outfit === "outfit_heroi") {
    const cape = mesh(new THREE.PlaneGeometry(0.9, 1.3), clothing); (cape.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; cape.position.set(0, 1.35, -0.4); cape.rotation.x = 0.15; group.add(cape);
  }
  if (avatar.accessories?.includes("acc_mochila")) { const pack = mesh(new THREE.BoxGeometry(0.5, 0.6, 0.25), tokenColor("--world-wood")); pack.position.set(0, 1.5, -0.4); group.add(pack); }
  if (avatar.accessories?.some((item) => item.includes("oculos"))) {
    for (const x of [-0.12, 0.12]) { const lens = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 24), eyeMaterial); lens.position.set(x, 2.48, 0.33); group.add(lens); }
  }
  group.userData.limbs = limbs;
  return group;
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

function makeReactionBench(era: ChemistryEra, resourceIds: string[]) {
  const group = new THREE.Group();
  const wood = tokenColor("--world-wood");
  const top = mesh(new THREE.BoxGeometry(3, 0.16, 1.15), wood); top.position.y = 1.05; group.add(top);
  for (const x of [-1.25, 1.25]) for (const z of [-0.4, 0.4]) {
    const leg = mesh(new THREE.CylinderGeometry(0.08, 0.11, 1, 12), wood); leg.position.set(x, 0.5, z); group.add(leg);
  }
  const models = resourceIds.map((id, index) => {
    const resource = era.resources.find((item) => item.id === id);
    const model = resource ? buildResourceModel(resource) : new THREE.Group();
    model.scale.setScalar(0.48);
    model.position.set((index - 1) * 0.85, 1.14, 0);
    model.userData.homeX = model.position.x;
    group.add(model);
    return model;
  });
  group.userData.resourceModels = models;
  group.visible = false;
  return group;
}

export default function AdventureWorld({ era, eraIndex, avatar, direction, paused, onCollect, collectedIds, position, onPosition, survival, onSurvival, activeTool, demonstration }: {
  era: ChemistryEra;
  eraIndex: number;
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
}) {
  const host = useRef<HTMLDivElement>(null);
  const demonstrationRef = useRef(demonstration);
  demonstrationRef.current = demonstration;
  const directionRef = useRef(direction);
  const pausedRef = useRef(paused);
  const collectRef = useRef(onCollect);
  const savedRef = useRef({ collectedIds, position, eraId: era.id });
  const positionRef = useRef(onPosition);
  const survivalRef = useRef(onSurvival);
  const simRef = useRef({ ...survival });
  savedRef.current = { collectedIds, position, eraId: era.id }; positionRef.current = onPosition;
        directionRef.current = direction; pausedRef.current = paused; collectRef.current = onCollect; survivalRef.current = onSurvival;
  useEffect(() => { simRef.current = { ...survival }; }, [survival.revision]);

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
    container.appendChild(renderer.domElement);
    const environment = applyStudioEnvironment(renderer, scene, 0.35);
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

    for (let index = 0; index < 26; index++) {
      const angle = index * 2.399;
      const radius = 12 + (index % 5) * 2.6;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (eraIndex < 8 && index % 3 !== 0) {
        const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.2, 14), tokenColor("--world-label"));
        (trunk.material as THREE.MeshStandardMaterial).map = surfaceTexture("#6b4a2b", "#2e1d0f", "grain");
        trunk.position.set(x, 1.1, z); scene.add(trunk);
        const leafColor = tokenColor("--world-leaf");
        [[0, 2.7, 0, 1.15], [0.55, 2.35, 0.2, 0.8], [-0.5, 2.4, -0.25, 0.85], [0.1, 3.35, -0.1, 0.75]].forEach(([dx, y, dz, radius], part) => {
          const crown = mesh(rockGeometry(radius, index * 7 + part, 0.9), leafColor.clone().offsetHSL(0, 0, (part % 2) * 0.04));
          (crown.material as THREE.MeshStandardMaterial).map = surfaceTexture("#4c7a3a", "#23411c");
          crown.position.set(x + dx, y, z + dz); scene.add(crown);
        });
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
    const campfire = makeCampfire();
    campfire.position.set(0, 0, 2.5);
    scene.add(campfire);
    const player = makeAvatar(avatar, eraIndex); scene.add(player);
    player.position.set(savedRef.current.position.x, 0, savedRef.current.position.z);
    const reactionBench = makeReactionBench(era, eraExperiment(era).steps.map((entry) => entry.resourceId));
    const reactionEffect = makeReactionEffect(eraExperiment(era).effect);
    reactionEffect.position.set(0, 1.35, 0.05);
    reactionEffect.visible = false;
    reactionBench.add(reactionEffect);
    scene.add(reactionBench);
    const heldTool = activeTool ? makeHeldTool(activeTool) : null;
    if (heldTool) {
      heldTool.position.set(0.75, 1.5, 0.18);
      heldTool.rotation.z = activeTool?.model === "sword" ? -0.3 : -0.12;
      player.add(heldTool);
    }
    const predators = [makePredator(), makePredator()];
    predators.forEach((predator) => scene.add(predator));
    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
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
    const clock = new THREE.Clock();
    let frame = 0;
    let lastPositionSave = 0;
    const debugWindow = window as typeof window & { __adventure?: {
      readonly state: AdventureSurvival & { player: AdventureDirection; collected: string[] };
      setTime: (seconds: number) => void;
      moveTo: (x: number, z: number) => void;
      sim: (seconds: number) => void;
    } };
    if (import.meta.env.DEV) debugWindow.__adventure = {
      get state() { return { ...simRef.current, player: { x: player.position.x, z: player.position.z }, collected: [...collected] }; },
      setTime(seconds) { simRef.current.worldTime = seconds; },
      moveTo(x, z) { player.position.set(x, 0, z); },
      sim(seconds) { for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) simRef.current = stepSurvival(simRef.current, 1 / 60); },
    };
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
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
        const limbs = player.userData.limbs as THREE.Object3D[];
        limbs.forEach((limb, index) => { limb.rotation.x = moving ? Math.sin(elapsed * 10 + index * Math.PI) * 0.55 : 0; });
        for (const object of pickups) {
          const resource = object.userData.resource as EraResource;
          if (collected.has(resource.id)) continue;
          (object.userData.body as THREE.Object3D).rotation.y += delta * 0.6;
          const mineral = ["stone", "metal", "crystal"].includes(resource.kind);
          const reach = activeTool?.model === "pick" && mineral ? 3.5 : 2.3;
          if (object.position.distanceTo(player.position) < reach) {
            collected.add(resource.id); scene.remove(object); collectRef.current(resource);
          }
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
      const demo = demonstrationRef.current;
      reactionBench.visible = !!demo;
      reactionEffect.visible = !!demo && demo.step === demo.total - 1;
      if (demo) {
        player.rotation.y = 0;
        reactionBench.position.set(player.position.x, 0, player.position.z + 1.75);
        const models = reactionBench.userData.resourceModels as THREE.Object3D[];
        models.forEach((model, index) => {
          model.visible = index <= demo.step;
          model.position.y = 1.14 + (index === demo.step ? Math.sin(elapsed * 4) * 0.06 : 0);
          model.rotation.y += index === demo.step ? delta * 1.5 : 0;
        });
        const demoLimbs = player.userData.limbs as THREE.Object3D[];
        demoLimbs.forEach((limb, index) => {
          if (index < 2) {
            limb.rotation.x = -0.75 - demo.step * 0.12 + Math.sin(elapsed * 5 + index) * 0.22;
            limb.rotation.z = index === 0 ? 0.18 : -0.18;
          } else {
            limb.rotation.x = 0;
          }
        });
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
      const desired = demo
        ? new THREE.Vector3(player.position.x + 3.4, 3.4, player.position.z + 5.2)
        : new THREE.Vector3(player.position.x + 7, 5.5, player.position.z + 8);
      camera.position.lerp(desired, 1 - Math.exp(-4 * delta));
      if (demo) camera.lookAt(player.position.x, 1.4, player.position.z + 0.8);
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
      if (debugWindow.__adventure) delete debugWindow.__adventure;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => { if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose(); material.dispose(); }); }
      });
      environment.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [era, eraIndex, avatar, activeTool]);

  return <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-border bg-secondary sm:h-[520px]">
    <div ref={host} className="h-full w-full" />
    {demonstration && <section className="absolute inset-x-3 bottom-3 space-y-2 rounded-xl border border-primary/40 bg-background/95 p-3 shadow-lg backdrop-blur sm:left-auto sm:w-[390px]" aria-label="Demonstração da reação">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-primary">ETAPA {demonstration.step + 1} DE {demonstration.total}</span><span className="text-xs text-muted-foreground">Seu personagem está realizando o experimento</span></div>
      <h3 className="font-black text-foreground">{demonstration.action}</h3>
      <p className="text-sm text-muted-foreground">{demonstration.observation}</p>
      <div className="flex gap-1" aria-hidden>{Array.from({ length: demonstration.total }, (_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= demonstration.step ? "bg-primary" : "bg-muted"}`} />)}</div>
      <Button className="w-full" onClick={demonstration.onAdvance}>{demonstration.step + 1 >= demonstration.total ? "Ver resultado e responder" : "Realizar próxima etapa"}</Button>
    </section>}
  </div>;
}
