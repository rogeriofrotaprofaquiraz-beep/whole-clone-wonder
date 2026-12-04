import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { ChemistryEra, EraResource } from "@/lib/chemistryEras";

export type AdventureDirection = { x: number; z: number };
export type AdventureAvatar = {
  skin_tone?: string | null;
  hair_color?: string | null;
  outfit?: string | null;
  accessories?: string[] | null;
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
  canvas.width = 512; canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.Sprite();
  context.fillStyle = tokenColor("--world-label-bg").getStyle();
  context.fillRect(8, 8, 496, 112);
  context.fillStyle = tokenColor("--world-label").getStyle();
  context.font = "bold 34px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 256, 64, 470);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(4, 1, 1);
  return sprite;
}
function resourceMesh(item: EraResource) {
  const group = new THREE.Group();
  const colors: Record<EraResource["kind"], string> = {
    wood: "--world-wood", stone: "--world-rock", plant: "--world-leaf", metal: "--world-metal",
    crystal: "--world-energy", liquid: "--world-water", tool: "--world-metal", energy: "--world-energy",
  };
  const geometry = item.kind === "tool" ? new THREE.BoxGeometry(1, 1, 1)
    : item.kind === "liquid" ? new THREE.CylinderGeometry(0.5, 0.6, 1, 8)
      : new THREE.DodecahedronGeometry(0.7, 0);
  const body = mesh(geometry, tokenColor(colors[item.kind]));
      body.position.y = 0.85;
  group.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: tokenColor("--world-energy") }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; group.add(ring);
  const label = labelSprite(`${item.icon} ${item.name}`);
  label.position.y = 2.3; group.add(label);
  return group;
}
function makeAvatar(avatar: AdventureAvatar, eraIndex: number) {
  const group = new THREE.Group();
  const skin = customColor(avatar.skin_tone, "--world-skin");
  const hair = customColor(avatar.hair_color, "--world-hair");
  const clothing = eraIndex < 1 ? tokenColor("--world-wood") : eraIndex < 7 ? tokenColor("--world-metal") : tokenColor("--primary");
  const torso = mesh(new THREE.BoxGeometry(0.9, 1.05, 0.45), clothing); torso.position.y = 1.55; group.add(torso);
  const head = mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), skin); head.position.y = 2.48; group.add(head);
  const hairTop = mesh(new THREE.BoxGeometry(0.76, 0.18, 0.76), hair); hairTop.position.y = 2.88; group.add(hairTop);
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: tokenColor("--world-label-bg") });
  for (const x of [-0.17, 0.17]) { const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), eyeMaterial); eye.position.set(x, 2.52, 0.375); group.add(eye); }
  const limbs: THREE.Mesh[] = [];
  for (const x of [-0.58, 0.58]) { const arm = mesh(new THREE.BoxGeometry(0.25, 1, 0.28), skin); arm.position.set(x, 1.52, 0); group.add(arm); limbs.push(arm); }
  for (const x of [-0.25, 0.25]) { const leg = mesh(new THREE.BoxGeometry(0.34, 0.9, 0.38), clothing); leg.position.set(x, 0.5, 0); group.add(leg); limbs.push(leg); }
  if (eraIndex >= 7) { const coat = mesh(new THREE.BoxGeometry(1, 0.75, 0.48), tokenColor("--world-label")); coat.position.set(0, 1.35, -0.01); group.add(coat); }
  if (avatar.accessories?.some((item) => item.includes("oculos"))) {
    for (const x of [-0.18, 0.18]) { const glass = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), eyeMaterial); glass.position.set(x, 2.52, 0.4); group.add(glass); }
  }
  group.userData.limbs = limbs;
  return group;
}

export default function AdventureWorld({ era, eraIndex, avatar, direction, paused, onCollect, collectedIds, position, onPosition }: {
  era: ChemistryEra;
  eraIndex: number;
  avatar: AdventureAvatar;
  direction: AdventureDirection;
  paused: boolean;
  onCollect: (resource: EraResource) => void;
  collectedIds: Set<string>;
  position: AdventureDirection;
  onPosition: (position: AdventureDirection) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const directionRef = useRef(direction);
  const pausedRef = useRef(paused);
  const collectRef = useRef(onCollect);
  const savedRef = useRef({ collectedIds, position, eraId: era.id });
  const positionRef = useRef(onPosition);
  savedRef.current = { collectedIds, position, eraId: era.id }; positionRef.current = onPosition;
  directionRef.current = direction; pausedRef.current = paused; collectRef.current = onCollect;

  useEffect(() => {
    if (!host.current) return;
    const container = host.current;
    const scene = new THREE.Scene();
    const sky = tokenColor("--world-sky");
    scene.background = sky;
    scene.fog = new THREE.Fog(sky, 22, 55);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    camera.position.set(7, 6, 9);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-label", `Mundo 3D: ${era.name}`);
    container.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(sky, tokenColor("--world-ground"), 2));
    const sun = new THREE.DirectionalLight(tokenColor("--world-label"), 2.5);
    sun.position.set(8, 15, 6); sun.castShadow = true; scene.add(sun);
    const ground = mesh(new THREE.PlaneGeometry(60, 60), tokenColor("--world-ground"));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const border = new THREE.GridHelper(60, 30, tokenColor("--world-rock"), tokenColor("--world-rock"));
    border.position.y = 0.015; scene.add(border);

    for (let index = 0; index < 26; index++) {
      const angle = index * 2.399;
      const radius = 12 + (index % 5) * 2.6;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (eraIndex < 8 && index % 3 !== 0) {
        const trunk = mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.7, 6), tokenColor("--world-wood"));
        trunk.position.set(x, 0.85, z); scene.add(trunk);
        const crown = mesh(new THREE.ConeGeometry(1.1, 2.4, 7), tokenColor("--world-leaf"));
        crown.position.set(x, 2.5, z); scene.add(crown);
      } else {
        const rock = mesh(new THREE.DodecahedronGeometry(0.7 + (index % 3) * 0.25, 0), tokenColor("--world-rock"));
        rock.position.set(x, 0.6, z); rock.rotation.set(angle, angle / 2, 0); scene.add(rock);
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
    const player = makeAvatar(avatar, eraIndex); scene.add(player);
    player.position.set(savedRef.current.position.x, 0, savedRef.current.position.z);
    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => { if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault(); keys.add(event.key.toLowerCase()); };
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const resize = () => {
      const width = container.clientWidth || 800, height = container.clientHeight || 500;
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(container); resize();
    const clock = new THREE.Clock();
    let frame = 0;
    let lastPositionSave = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (!pausedRef.current) {
        let x = directionRef.current.x + (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
        let z = directionRef.current.z + (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
        const length = Math.hypot(x, z);
        if (length > 0) {
          x /= length; z /= length;
          player.position.x = THREE.MathUtils.clamp(player.position.x + x * delta * 5, -25, 25);
          player.position.z = THREE.MathUtils.clamp(player.position.z + z * delta * 5, -25, 25);
          player.rotation.y = Math.atan2(x, z);
          if (elapsed - lastPositionSave >= 0.5) {
            positionRef.current({ x: player.position.x, z: player.position.z });
            lastPositionSave = elapsed;
          }
          const limbs = player.userData.limbs as THREE.Mesh[];
          limbs.forEach((limb, index) => { limb.rotation.x = Math.sin(elapsed * 10 + index * Math.PI) * 0.55; });
        }
        for (const object of resources) {
          if (collected.has(object.userData.resource.id)) continue;
          object.rotation.y += delta;
          const resource = object.userData.resource as EraResource;
          if (object.position.distanceTo(player.position) < 2.3) {
            collected.add(resource.id); scene.remove(object); collectRef.current(resource);
          }
        }
      }
      const desired = new THREE.Vector3(player.position.x + 7, 5.5, player.position.z + 8);
      camera.position.lerp(desired, 0.06); camera.lookAt(player.position.x, 1.35, player.position.z);
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      if (savedRef.current.eraId === era.id) positionRef.current({ x: player.position.x, z: player.position.z });
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => material.dispose()); }
      });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [era, eraIndex, avatar]);

  return <div ref={host} className="h-[420px] w-full overflow-hidden rounded-xl border border-border bg-secondary sm:h-[520px]" />;
}
