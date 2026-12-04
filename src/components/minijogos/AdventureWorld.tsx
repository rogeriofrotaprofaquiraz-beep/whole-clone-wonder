import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { ChemistryEra, EraResource } from "@/lib/chemistryEras";
import { cameraRelativeMovement, isNight, stepSurvival, survivalProtection, type AdventureDirection, type AdventureSurvival } from "@/game/sim/adventureSurvival";

export type { AdventureDirection } from "@/game/sim/adventureSurvival";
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
    const stone = mesh(new THREE.DodecahedronGeometry(0.28, 0), tokenColor("--world-rock"));
    stone.position.set(Math.cos(angle) * 1.05, 0.2, Math.sin(angle) * 1.05);
    group.add(stone);
  }
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    const log = mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.6, 8), tokenColor("--world-wood"));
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
  const body = mesh(new THREE.BoxGeometry(1.25, 0.65, 0.55), color);
  body.position.y = 0.85;
  group.add(body);
  const head = mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), color);
  head.position.set(0, 1.15, 0.55);
  group.add(head);
  for (const x of [-0.4, 0.4]) for (const z of [-0.18, 0.18]) {
    const leg = mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), color);
    leg.position.set(x, 0.35, z);
    group.add(leg);
  }
  for (const x of [-0.18, 0.18]) {
    const ear = mesh(new THREE.ConeGeometry(0.12, 0.35, 4), color);
    ear.position.set(x, 1.58, 0.55);
    group.add(ear);
  }
  return group;
}
function groundTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = tokenColor("--world-ground").getStyle();
    context.fillRect(0, 0, 128, 128);
    context.fillStyle = tokenColor("--world-leaf").getStyle();
    for (let index = 0; index < 180; index++) context.fillRect((index * 47) % 128, (index * 83) % 128, 2, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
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

export default function AdventureWorld({ era, eraIndex, avatar, direction, paused, onCollect, collectedIds, position, onPosition, survival, onSurvival }: {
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
}) {
  const host = useRef<HTMLDivElement>(null);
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
    scene.fog = new THREE.Fog(sky, 22, 55);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    camera.position.set(7, 6, 9);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-label", `Mundo 3D: ${era.name}`);
    container.appendChild(renderer.domElement);
    const hemisphere = new THREE.HemisphereLight(sky, tokenColor("--world-ground"), 2);
    scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(tokenColor("--world-label"), 2.5);
    sun.position.set(8, 15, 6); sun.castShadow = true; scene.add(sun);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: tokenColor("--world-label"), map: groundTexture(), roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMaterial);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const daySky = tokenColor("--world-sky");
    const nightSky = tokenColor("--world-night-sky");
    let nightBlend = 0;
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
    const torch = makeFlame(0.32);
    const torchStick = mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.3, 7), tokenColor("--world-wood"));
    torchStick.position.y = -0.35;
    torch.add(torchStick);
    torch.position.set(0.75, 1.65, 0.1);
    player.add(torch);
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
        const limbs = player.userData.limbs as THREE.Mesh[];
        limbs.forEach((limb, index) => { limb.rotation.x = moving ? Math.sin(elapsed * 10 + index * Math.PI) * 0.55 : 0; });
        for (const object of pickups) {
          const resource = object.userData.resource as EraResource;
          if (collected.has(resource.id)) continue;
          object.rotation.y += delta;
          if (object.position.distanceTo(player.position) < 2.3) {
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
      const night = isNight(simRef.current.worldTime);
      nightBlend = THREE.MathUtils.damp(nightBlend, night ? 1 : 0, 2, delta);
      sky.copy(daySky).lerp(nightSky, nightBlend);
      scene.fog?.color.copy(sky);
      if (scene.fog instanceof THREE.Fog) scene.fog.far = night ? 38 : 55;
      hemisphere.intensity = THREE.MathUtils.lerp(2, 0.55, nightBlend);
      sun.intensity = THREE.MathUtils.lerp(2.5, 0.18, nightBlend);
      campfire.visible = eraIndex === 0 || simRef.current.fireDiscovered;
      const flame = campfire.userData.flame as THREE.Group;
      flame.visible = simRef.current.fireDiscovered && simRef.current.fireFuel > 0;
      const outer = flame.userData.outer as THREE.Mesh;
      outer.scale.set(1 + Math.sin(elapsed * 13) * 0.08, 1 + Math.sin(elapsed * 17) * 0.12, 1);
      (flame.userData.light as THREE.PointLight).intensity = 4.5 + Math.sin(elapsed * 19) * 0.7;
      torch.visible = simRef.current.torchLit && simRef.current.torchFuel > 0;
      (torch.userData.outer as THREE.Mesh).scale.y = 1 + Math.sin(elapsed * 16) * 0.12;
      predators.forEach((predator, index) => {
        predator.visible = night && eraIndex < 4;
        if (!predator.visible) return;
        const angle = elapsed * 0.12 + index * Math.PI;
        const radius = simRef.current.predatorThreat ? 4.5 : 13;
        predator.position.set(player.position.x + Math.cos(angle) * radius, 0, player.position.z + Math.sin(angle) * radius);
        predator.lookAt(player.position.x, 0.8, player.position.z);
      });
      const desired = new THREE.Vector3(player.position.x + 7, 5.5, player.position.z + 8);
      camera.position.lerp(desired, 1 - Math.exp(-4 * delta));
      camera.lookAt(player.position.x, 1.35, player.position.z);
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
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [era, eraIndex, avatar]);

  return <div ref={host} className="h-[420px] w-full overflow-hidden rounded-xl border border-border bg-secondary sm:h-[520px]" />;
}
