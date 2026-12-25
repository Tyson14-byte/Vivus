"use client";

import { useEffect, useRef } from "react";

type ThreeModule = typeof import("three");
type BufferGeometry = import("three").BufferGeometry;
type Material = import("three").Material;
type Mesh = import("three").Mesh;

/* -------------------------------------------------------------------------- */
/*  Scene description                                                         */
/* -------------------------------------------------------------------------- */

type TileKind = "slip" | "wide" | "square" | "ring" | "coin" | "dot";
type TileColor = "paper" | "peach" | "marigold" | "teal" | "ink";
type TileDecor = "lines" | "emblem" | "none";

/**
 * `fx` / `fy` anchor a tile in normalised frame coordinates (-1 = left /
 * bottom edge, +1 = right / top edge). Anchoring to the frame instead of raw
 * world units keeps tiles in the margins — above the headline, in the left
 * gutter, around the case-file card — at every desktop width.
 */
type TileSpec = {
  kind: TileKind;
  color: TileColor;
  decor?: TileDecor;
  fx: number;
  fy: number;
  /** Depth: more negative = farther away = smaller and calmer. */
  z: number;
  rot: [number, number, number];
  scale: number;
  phase: number;
  speed: number;
};

const COLORS: Record<TileColor, number> = {
  paper: 0xfffaf0,
  peach: 0xf9e2cd,
  marigold: 0xf4a261,
  teal: 0x2a9d8f,
  ink: 0x14213d,
};

const TILES: TileSpec[] = [
  /* Left gutter, beside the headline — kept at the very edge so the copy
     (which starts ~50px from the viewport edge at 1280px) stays clean. */
  { kind: "slip", color: "paper", decor: "lines", fx: -0.99, fy: 0.5, z: -1.2, rot: [0.08, 0.5, -0.18], scale: 0.64, phase: 0.3, speed: 0.5 },
  { kind: "ring", color: "marigold", fx: -0.974, fy: 0.02, z: -2.6, rot: [0.4, 0.3, 0.2], scale: 0.46, phase: 3.6, speed: 0.6 },
  { kind: "square", color: "ink", decor: "emblem", fx: -0.99, fy: -0.6, z: -1.5, rot: [-0.1, 0.45, 0.16], scale: 0.52, phase: 4.0, speed: 0.44 },
  { kind: "wide", color: "teal", decor: "lines", fx: -0.97, fy: -0.98, z: -2.6, rot: [0.25, -0.35, -0.2], scale: 0.5, phase: 1.9, speed: 0.46 },

  /* Top margin, above the eyebrow and headline */
  { kind: "square", color: "peach", decor: "emblem", fx: -0.52, fy: 0.94, z: -2.4, rot: [0.2, -0.4, 0.12], scale: 0.6, phase: 1.4, speed: 0.62 },
  { kind: "ring", color: "teal", fx: -0.24, fy: 0.92, z: -2.8, rot: [0.2, 0.4, 0], scale: 0.48, phase: 0.1, speed: 0.64 },
  { kind: "coin", color: "marigold", fx: 0.02, fy: 0.92, z: -3.1, rot: [Math.PI / 2 + 0.15, 0.2, 0.1], scale: 0.55, phase: 5.8, speed: 0.7 },
  { kind: "slip", color: "marigold", decor: "lines", fx: 0.44, fy: 0.93, z: -2.3, rot: [0.15, -0.45, 0.2], scale: 0.58, phase: 2.2, speed: 0.48 },

  /* Right edge / under the case-file card */
  { kind: "square", color: "paper", decor: "emblem", fx: 0.965, fy: 0.52, z: -1.2, rot: [0.15, -0.45, 0.15], scale: 0.58, phase: 0.9, speed: 0.55 },
  { kind: "wide", color: "marigold", decor: "lines", fx: 0.78, fy: -0.7, z: -1.6, rot: [0.25, -0.35, -0.2], scale: 0.66, phase: 3.1, speed: 0.5 },
  { kind: "square", color: "teal", decor: "emblem", fx: 0.975, fy: -0.44, z: -2.0, rot: [0.1, 0.45, -0.12], scale: 0.5, phase: 0.9, speed: 0.55 },

  /* Small drifting particles — tiny, so they can float near the copy safely */
  { kind: "dot", color: "marigold", fx: -0.36, fy: 0.845, z: -3.2, rot: [0, 0, 0], scale: 0.9, phase: 0.7, speed: 0.5 },
  { kind: "dot", color: "teal", fx: 0.16, fy: 0.84, z: -3.4, rot: [0, 0, 0], scale: 0.8, phase: 2.9, speed: 0.6 },
  { kind: "dot", color: "marigold", fx: 0.925, fy: 0.08, z: -3.0, rot: [0, 0, 0], scale: 0.85, phase: 4.4, speed: 0.55 },
  { kind: "dot", color: "teal", fx: -0.97, fy: -0.3, z: -3.4, rot: [0, 0, 0], scale: 0.8, phase: 5.3, speed: 0.5 },
  { kind: "dot", color: "ink", fx: 0.06, fy: -0.58, z: -3.8, rot: [0, 0, 0], scale: 0.7, phase: 1.1, speed: 0.7 },
];

const FOV = 38;
const CAMERA_Z = 10;
const HALF_TAN = Math.tan((FOV * Math.PI) / 360);

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Floating 3D tiles around the hero (Three.js / WebGL), decorative only.
 * - Wide desktop (>= 1280px) only: below that the copy needs the full width,
 *   so tablets and phones never download the 3D chunk at all.
 * - Loaded after first paint; paused when off-screen or when the tab is hidden.
 * - Skipped for reduced motion; any WebGL failure is silent.
 */
export function HeroTiles() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(min-width: 1280px)").matches) return;

    let disposed = false;
    let teardown: (() => void) | undefined;
    let idleId: number | undefined;
    let timeoutId: number | undefined;

    const start = () => {
      void import("three")
        .then((THREE) => {
          if (disposed) return;
          teardown = mountTiles(THREE, host);
        })
        .catch(() => {
          /* WebGL unavailable: the hero is complete without the decoration. */
        });
    };

    const w = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      idleId = w.requestIdleCallback(start, { timeout: 1400 });
    } else {
      timeoutId = window.setTimeout(start, 300);
    }

    return () => {
      disposed = true;
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      teardown?.();
      delete host.dataset.vivusTiles;
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="hero-tiles"
      aria-hidden="true"
      data-hero-tiles
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Three.js scene                                                            */
/* -------------------------------------------------------------------------- */

function roundedRectShape(THREE: ThreeModule, w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

const TILE_DIMS: Record<
  "slip" | "wide" | "square",
  { w: number; h: number; r: number; depth: number }
> = {
  slip: { w: 1.15, h: 1.45, r: 0.16, depth: 0.14 },
  wide: { w: 1.7, h: 0.74, r: 0.3, depth: 0.14 },
  square: { w: 1.12, h: 1.12, r: 0.22, depth: 0.14 },
};

function mountTiles(THREE: ThreeModule, host: HTMLElement): (() => void) | undefined {
  let renderer: import("three").WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    return undefined;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.domElement.setAttribute("data-hero-tiles-canvas", "");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAMERA_Z);

  const group = new THREE.Group();
  scene.add(group);

  // Soft, warm studio lighting that matches the paper palette.
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8c97ab, 1.7));
  const keyLight = new THREE.DirectionalLight(0xfff3df, 2.5);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xbfe8e1, 1.2);
  fillLight.position.set(-6, -3, 5);
  scene.add(fillLight);

  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const materialCache = new Map<string, Material>();

  const material = (
    color: number,
    opts: { roughness?: number; metalness?: number } = {},
  ): Material => {
    const roughness = opts.roughness ?? 0.48;
    const metalness = opts.metalness ?? 0.04;
    const key = `${color}-${roughness}-${metalness}`;
    let m = materialCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      materialCache.set(key, m);
      materials.push(m);
    }
    return m;
  };

  const extrudeCache = new Map<string, BufferGeometry>();
  const roundedExtrude = (
    w: number,
    h: number,
    r: number,
    depth: number,
    bevel = 0.035,
  ): BufferGeometry => {
    const key = `rr-${w}-${h}-${r}-${depth}-${bevel}`;
    let geo = extrudeCache.get(key);
    if (!geo) {
      geo = new THREE.ExtrudeGeometry(roundedRectShape(THREE, w, h, r), {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 6,
      });
      geo.center();
      extrudeCache.set(key, geo);
      geometries.push(geo);
    }
    return geo;
  };

  const torusCache = new Map<string, BufferGeometry>();
  const torus = (radius: number, tube: number): BufferGeometry => {
    const key = `${radius}-${tube}`;
    let geo = torusCache.get(key);
    if (!geo) {
      geo = new THREE.TorusGeometry(radius, tube, 20, 56);
      torusCache.set(key, geo);
      geometries.push(geo);
    }
    return geo;
  };

  const dotGeo = new THREE.SphereGeometry(0.085, 14, 10);
  geometries.push(dotGeo);

  type AnimatedTile = {
    holder: import("three").Group;
    mesh: Mesh;
    spec: TileSpec;
    baseX: number;
    baseY: number;
  };
  const animated: AnimatedTile[] = [];

  for (const spec of TILES) {
    const holder = new THREE.Group();
    holder.scale.setScalar(spec.scale);

    let mesh: Mesh;

    if (spec.kind === "dot") {
      mesh = new THREE.Mesh(
        dotGeo,
        material(COLORS[spec.color], { roughness: 0.35, metalness: 0.1 }),
      );
    } else if (spec.kind === "ring") {
      mesh = new THREE.Mesh(torus(0.42, 0.13), material(COLORS[spec.color]));
    } else if (spec.kind === "coin") {
      const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 44);
      geometries.push(coinGeo);
      mesh = new THREE.Mesh(
        coinGeo,
        material(COLORS[spec.color], { roughness: 0.3, metalness: 0.25 }),
      );
    } else {
      const dims = TILE_DIMS[spec.kind];
      mesh = new THREE.Mesh(
        roundedExtrude(dims.w, dims.h, dims.r, dims.depth),
        material(COLORS[spec.color]),
      );
      const frontZ = dims.depth / 2 + 0.035;

      if (spec.decor === "lines") {
        const isPale = spec.color === "paper" || spec.color === "peach";
        const isWarm = spec.color === "marigold";
        const lineColor = isPale ? 0xcbbda6 : isWarm ? 0xfff4e6 : 0xe3f3ef;
        const rows =
          spec.kind === "slip"
            ? [
                { y: 0.3, w: 0.56 },
                { y: 0.08, w: 0.42 },
                { y: -0.14, w: 0.6 },
              ]
            : [
                { y: 0.09, w: 0.52 },
                { y: -0.13, w: 0.34 },
              ];
        for (const row of rows) {
          const strip = new THREE.Mesh(
            roundedExtrude(row.w, 0.075, 0.036, 0.02, 0.008),
            material(lineColor, { roughness: 0.62 }),
          );
          strip.position.set(
            -dims.w * 0.5 + 0.24 + row.w * 0.5 - 0.1,
            row.y,
            frontZ + 0.02,
          );
          mesh.add(strip);
        }
      } else if (spec.decor === "emblem") {
        const emblemColor =
          spec.color === "ink" ? COLORS.marigold : COLORS.paper;
        const emblem = new THREE.Mesh(
          torus(0.21, 0.055),
          material(emblemColor, { roughness: 0.42 }),
        );
        emblem.position.set(0, 0, frontZ + 0.035);
        mesh.add(emblem);
      }
    }

    mesh.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    holder.add(mesh);
    group.add(holder);
    animated.push({ holder, mesh, spec, baseX: 0, baseY: 0 });
  }

  /* ----- sizing: project frame anchors into world space ----- */
  const resize = () => {
    const rect = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    for (const item of animated) {
      const dist = CAMERA_Z - item.spec.z;
      item.baseX = item.spec.fx * HALF_TAN * aspect * dist;
      item.baseY = item.spec.fy * HALF_TAN * dist;
      item.holder.position.set(item.baseX, item.baseY, item.spec.z);
    }
  };
  resize();

  /* ----- pointer parallax ----- */
  const pointer = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  /* ----- animation loop with pause/resume ----- */
  let raf = 0;
  let running = false;
  let visible = true;
  let previous = 0;

  const renderFrame = (now: number) => {
    const dt = Math.min(0.05, previous ? (now - previous) / 1000 : 0.016);
    previous = now;
    const t = now / 1000;

    for (const item of animated) {
      const { spec, holder, mesh, baseX, baseY } = item;
      if (spec.kind === "dot") {
        holder.position.x = baseX + Math.sin(t * 0.5 + spec.phase) * 0.08;
        holder.position.y =
          baseY + Math.sin(t * 0.7 + spec.phase * 1.3) * 0.16;
        continue;
      }
      holder.position.x = baseX + Math.sin(t * 0.3 + spec.phase * 1.7) * 0.05;
      holder.position.y = baseY + Math.sin(t * 0.55 + spec.phase) * 0.15;

      const base = spec.rot;
      mesh.rotation.x =
        base[0] + Math.sin(t * 0.42 + spec.phase) * 0.07;
      mesh.rotation.y =
        base[1] + Math.sin(t * spec.speed + spec.phase) * 0.28;
      mesh.rotation.z =
        base[2] + Math.cos(t * 0.36 + spec.phase) * 0.05;
    }

    const ease = 1 - Math.exp(-dt * 2.6);
    group.rotation.y += (pointer.x * 0.05 - group.rotation.y) * ease;
    group.rotation.x += (pointer.y * 0.035 - group.rotation.x) * ease;

    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    if (!running) return;
    renderFrame(now);
    raf = window.requestAnimationFrame(tick);
  };

  const sync = () => {
    const shouldRun = visible && document.visibilityState === "visible";
    if (shouldRun && !running) {
      running = true;
      previous = 0;
      raf = window.requestAnimationFrame(tick);
    } else if (!shouldRun && running) {
      running = false;
      window.cancelAnimationFrame(raf);
    }
  };

  const intersection = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.01 },
  );
  intersection.observe(host);

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!running) renderFrame(performance.now());
  });
  resizeObserver.observe(host);

  document.addEventListener("visibilitychange", sync);

  // First paint immediately, then let the loop take over.
  renderer.render(scene, camera);
  sync();
  host.dataset.vivusTiles = "ready";

  return () => {
    running = false;
    window.cancelAnimationFrame(raf);
    intersection.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pointermove", onPointerMove);
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
