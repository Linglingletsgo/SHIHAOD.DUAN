'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { MotionValue } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { DisciplineId } from '@/data/skills/types';
import type { Work } from '@/data/works';

/*
 * 首页进度条：贯穿全屏高度的 3D 根茎。
 * - 一条主根从上到下穿过所有作品，两头各多出一段伸到画面外（根从画外穿进来、再穿出去，不留断头）；学科节点散在两侧（有纵深），同一学科连向多个作品
 * - 整张网先以淡淡的虚影出现；往下滚动，实体的根从上往下长，长到哪个作品就点亮哪个
 * - 根须是渐细的管道，沿途长出细根毛；节点是带起伏的有机「球根」
 * - 光点沿已长出的根流动，周围有浮尘
 */

/** 作品段的高度（取景按这一段）；主根上下再各延长 EXTEND，伸出画面 */
const HEIGHT = 6;
const EXTEND = 3;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 渐细的管道：半径从 r0 渐变到 r1 */
function taperedTube(curve: THREE.Curve<THREE.Vector3>, segments: number, r0: number, r1: number, radial = 7) {
  const geometry = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i += 1) {
    const center = curve.getPointAt(i / segments);
    const radius = THREE.MathUtils.lerp(r0, r1, i / segments);
    for (let j = 0; j <= radial; j += 1) {
      const index = i * (radial + 1) + j;
      v.fromBufferAttribute(position, index).sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(index, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** 有机球根：顶点带随机起伏的多面体 */
function bulb(rand: () => number, radius: number) {
  const geometry = new THREE.IcosahedronGeometry(radius, 3);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const lumps = Array.from({ length: 4 }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize());
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i);
    const normal = v.clone().normalize();
    const bump = lumps.reduce((sum, lump) => sum + Math.max(0, normal.dot(lump)) ** 4 * 0.25, 0);
    v.multiplyScalar(1 + bump + (rand() - 0.5) * 0.06);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** 一簇细根毛：从曲线上的随机点向外、略向下游走 */
function rootHairs(rand: () => number, curve: THREE.Curve<THREE.Vector3>, count: number, length: number) {
  return Array.from({ length: count }, () => {
    const t = 0.1 + rand() * 0.8;
    const start = curve.getPointAt(t);
    const dir = new THREE.Vector3(rand() - 0.5, -0.3 - rand() * 0.5, rand() - 0.5).normalize();
    const pts = [start.clone()];
    const p = start.clone();
    const steps = 5 + Math.floor(rand() * 4);
    for (let i = 0; i < steps; i += 1) {
      dir.add(new THREE.Vector3((rand() - 0.5) * 0.7, (rand() - 0.6) * 0.4, (rand() - 0.5) * 0.7)).normalize();
      p.addScaledVector(dir, (length / steps) * (0.6 + rand() * 0.8));
      pts.push(p.clone());
    }
    return { t, geometry: taperedTube(new THREE.CatmullRomCurve3(pts), 20, 0.006, 0.0015, 4) };
  });
}

type Piece = { geometry: THREE.BufferGeometry; ghost: THREE.BufferGeometry; count: number; start: number; work: number; hair: boolean };
type Built = {
  stem: Piece;
  stemU: (p: number) => number;
  workPos: THREE.Vector3[];
  workT: number[];
  disciplinePos: THREE.Vector3[];
  pieces: Piece[]; // 学科根须 + 根毛
  flowCurves: { curve: THREE.Curve<THREE.Vector3>; start: number; work: number }[];
  workGeometries: THREE.BufferGeometry[];
  disciplineGeometries: THREE.BufferGeometry[];
};

/** 同一几何体的两份：实体（按进度截取）和虚影（始终完整） */
function piece(geometry: THREE.BufferGeometry, start: number, work: number, hair: boolean): Piece {
  return { geometry, ghost: geometry.clone(), count: geometry.index?.count ?? 0, start, work, hair };
}

function build(works: readonly Work[]): Built {
  const rand = mulberry32(0x900d);
  const n = works.length;

  // 主根：从画面上方外一直长到画面下方外，x/z 轻微游走
  const top = HEIGHT / 2 + EXTEND;
  const total = HEIGHT + EXTEND * 2;
  const stemPoints: THREE.Vector3[] = [];
  for (let k = 0, x = 0, z = 0; k <= 48; k += 1) {
    x = x * 0.75 + (rand() - 0.5) * 0.22;
    z = z * 0.75 + (rand() - 0.5) * 0.22;
    stemPoints.push(new THREE.Vector3(x, top - (k / 48) * total, z));
  }
  const stemCurve = new THREE.CatmullRomCurve3(stemPoints);
  // 进度 p（0 = 第一个作品前，1 = 最后一个作品后）↔ 主根弧长位置 u：按高度查表
  const samples = Array.from({ length: 401 }, (_, i) => stemCurve.getPointAt(i / 400).y);
  const uAtY = (y: number) => {
    const i = samples.findIndex((sy) => sy <= y);
    if (i <= 0) return i === 0 ? 0 : 1;
    return (i - 1 + (samples[i - 1] - y) / (samples[i - 1] - samples[i])) / 400;
  };
  const stemU = (p: number) => uAtY(HEIGHT / 2 - p * HEIGHT);
  const stemP = (u: number) => (HEIGHT / 2 - stemCurve.getPointAt(u).y) / HEIGHT;
  const workT = works.map((_, i) => (i + 0.5) / n);
  const workPos = workT.map((t) => stemCurve.getPointAt(stemU(t)));

  // 学科：高度取它连接的作品的平均高度，散在两侧并带纵深
  const disciplines = [...new Set(works.flatMap((work) => work.disciplines))] as DisciplineId[];
  const disciplinePos = disciplines.map((id, i) => {
    const ys = works.flatMap((work, w) => (work.disciplines.includes(id) ? [workPos[w].y] : []));
    const y = ys.reduce((a, b) => a + b, 0) / ys.length + (rand() - 0.5) * 0.4;
    const angle = (i / disciplines.length) * Math.PI * 2 + rand() * 0.6;
    const radius = 0.55 + rand() * 0.35;
    return new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  });

  const pieces: Piece[] = [];
  const flowCurves: Built['flowCurves'] = [{ curve: stemCurve, start: -EXTEND / HEIGHT, work: -1 }];
  works.forEach((work, w) => {
    work.disciplines.forEach((id) => {
      const a = workPos[w];
      const b = disciplinePos[disciplines.indexOf(id)];
      const mid = (t: number) => a.clone().lerp(b, t).add(new THREE.Vector3(rand() - 0.5, (rand() - 0.5) * 0.6, rand() - 0.5).multiplyScalar(0.35));
      const curve = new THREE.CatmullRomCurve3([a.clone(), mid(0.3), mid(0.65), b.clone()]);
      pieces.push(piece(taperedTube(curve, 60, 0.022, 0.008, 7), workT[w], w, false));
      flowCurves.push({ curve, start: workT[w], work: w });
      rootHairs(rand, curve, 4 + Math.floor(rand() * 4), 0.28).forEach((hair) => pieces.push(piece(hair.geometry, workT[w] + 0.02, w, true)));
    });
  });
  // 主根上也长根毛
  rootHairs(rand, stemCurve, 34, 0.32).forEach((hair) => pieces.push(piece(hair.geometry, stemP(hair.t), -1, true)));

  return {
    stem: piece(taperedTube(stemCurve, 480, 0.045, 0.012, 9), 0, -1, false),
    stemU,
    workPos,
    workT,
    disciplinePos,
    pieces,
    flowCurves,
    workGeometries: works.map(() => bulb(rand, 0.085)),
    disciplineGeometries: disciplines.map(() => bulb(rand, 0.05)),
  };
}

function cssColor(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return new THREE.Color(value || fallback);
}

function dotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

const FLOW_COUNT = 160;
const DUST_COUNT = 340;
const drawPart = (p: Piece, f: number) => p.geometry.setDrawRange(0, Math.floor((p.count * Math.min(1, Math.max(0, f))) / 6) * 6);

/** 相机距离按画布比例自适应：作品段占满画面高度，主根两头伸出画外 */
function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const half = THREE.MathUtils.degToRad(perspective.fov / 2);
    const byHeight = (HEIGHT * 1.1) / 2 / Math.tan(half);
    // 横向允许学科节点转到画布边缘外一点（画布左边缘有渐隐遮罩，右边本来就伸出屏幕）
    const byWidth = 0.75 / (Math.tan(half) * (size.width / size.height));
    perspective.position.set(0, 0, Math.max(byHeight, byWidth));
    perspective.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Model({ works, progress, reduceMotion }: { works: readonly Work[]; progress: MotionValue<number>; reduceMotion: boolean }) {
  const built = useMemo(() => build(works), [works]);
  const group = useRef<THREE.Group>(null);
  const workMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const smooth = useRef(0);

  const palette = useMemo(
    () => ({ ink: cssColor('--color-zinc-200', '#1a1a1a'), dim: cssColor('--color-zinc-600', '#858585'), brick: cssColor('--color-brick', '#a8432a') }),
    [],
  );

  const materials = useMemo(() => {
    const standard = (color: THREE.Color, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...extra });
    return {
      ghost: new THREE.MeshStandardMaterial({ color: palette.dim, roughness: 0.8, transparent: true, opacity: 0.16, depthWrite: false }),
      stem: standard(palette.ink),
      pieces: works.map(() => standard(palette.ink)),
      hairs: standard(palette.ink, { transparent: true, opacity: 0.7 }),
      works: works.map(() => standard(palette.ink, { roughness: 0.35, metalness: 0.15 })),
      discipline: standard(palette.brick, { roughness: 0.4 }),
    };
  }, [works, palette]);

  const particles = useMemo(() => {
    const rand = mulberry32(0xf10);
    const texture = dotTexture();
    const flow = new THREE.BufferGeometry();
    flow.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLOW_COUNT * 3), 3));
    flow.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FLOW_COUNT * 3), 3));
    const state = Array.from({ length: FLOW_COUNT }, () => ({ curve: Math.floor(rand() * built.flowCurves.length), s: rand(), v: 0.003 + rand() * 0.006 }));
    const dust = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i += 1) dustPositions.set([(rand() - 0.5) * 2.2, (rand() - 0.5) * (HEIGHT + EXTEND * 2), (rand() - 0.5) * 2.2], i * 3);
    dust.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    return {
      rand,
      texture,
      flow,
      state,
      // three.js 的点大小随视距缩放，这里的数值换算到屏幕上约 5–8px
      flowMaterial: new THREE.PointsMaterial({ size: 0.32, map: texture, vertexColors: true, transparent: true, depthWrite: false }),
      dust,
      dustMaterial: new THREE.PointsMaterial({ size: 0.12, map: texture, color: palette.dim, transparent: true, depthWrite: false, opacity: 0.45 }),
    };
  }, [built, palette]);

  useEffect(
    () => () => {
      [built.stem, ...built.pieces].forEach((p) => {
        p.geometry.dispose();
        p.ghost.dispose();
      });
      [...built.workGeometries, ...built.disciplineGeometries].forEach((g) => g.dispose());
      [materials.ghost, materials.stem, materials.hairs, materials.discipline, ...materials.pieces, ...materials.works, particles.flowMaterial, particles.dustMaterial].forEach((m) => m.dispose());
      particles.flow.dispose();
      particles.dust.dispose();
      particles.texture.dispose();
    },
    [built, materials, particles],
  );

  useFrame((state, delta) => {
    const target = Math.min(1, Math.max(0, progress.get()));
    smooth.current += (target - smooth.current) * Math.min(1, delta * 5);
    const p = smooth.current;
    const n = works.length;
    const current = Math.min(n - 1, Math.floor(target * n));
    const t = state.clock.elapsedTime;

    if (group.current && !reduceMotion) group.current.rotation.y = t * 0.18;

    // 实体的根从上往下长（画面上方外的那段一开始就是长好的）
    const stemGrown = built.stemU(p);
    drawPart(built.stem, stemGrown);
    built.pieces.forEach((part) => drawPart(part, part.work === -1 ? (p - part.start) * 8 : (p - part.start) * n * 1.6));

    works.forEach((_, i) => {
      const reached = p >= built.workT[i] - 0.01;
      const isCurrent = i === current && reached;
      const pieceMaterial = materials.pieces[i];
      pieceMaterial.color.copy(isCurrent ? palette.brick : palette.ink);
      pieceMaterial.emissive.copy(palette.brick);
      pieceMaterial.emissiveIntensity = isCurrent ? 0.35 + (reduceMotion ? 0 : Math.sin(t * 3) * 0.12) : 0;

      const workMaterial = materials.works[i];
      workMaterial.color.copy(isCurrent ? palette.brick : reached ? palette.ink : palette.dim);
      workMaterial.emissive.copy(palette.brick);
      workMaterial.emissiveIntensity = isCurrent ? 0.3 : 0;
      const mesh = workMeshes.current[i];
      if (mesh) mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, isCurrent ? 1.6 : reached ? 1 : 0.7, Math.min(1, delta * 6)));
    });

    // 粒子只在已经长出来的根上流动
    const positions = particles.flow.getAttribute('position') as THREE.BufferAttribute;
    const colors = particles.flow.getAttribute('color') as THREE.BufferAttribute;
    particles.state.forEach((item, i) => {
      const flow = built.flowCurves[item.curve];
      const limit = flow.work === -1 ? stemGrown : Math.min(1, (p - flow.start) * n * 1.6);
      if (!reduceMotion) item.s += item.v * (flow.work === current ? 1.6 : 1);
      if (item.s >= 1 || limit <= 0) {
        item.s = 0;
        item.curve = Math.floor(particles.rand() * built.flowCurves.length);
      }
      // 还没长出来的根上的粒子移出画面
      const point = limit <= 0 ? new THREE.Vector3(0, 999, 0) : flow.curve.getPointAt(Math.min(item.s, limit));
      positions.setXYZ(i, point.x, point.y, point.z);
      const c = flow.work === current ? palette.brick : palette.dim;
      colors.setXYZ(i, c.r, c.g, c.b);
    });
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    if (!reduceMotion) particles.dust.rotateY(delta * 0.02);
  });

  return (
    <group ref={group}>
      {/* 虚影：整张网的全貌 */}
      {[built.stem, ...built.pieces].map((part, i) => (
        <mesh key={`ghost-${i}`} geometry={part.ghost} material={materials.ghost} />
      ))}
      {/* 实体：随滚动生长 */}
      <mesh geometry={built.stem.geometry} material={materials.stem} />
      {built.pieces.map((part, i) => (
        <mesh key={i} geometry={part.geometry} material={part.hair || part.work === -1 ? materials.hairs : materials.pieces[part.work]} />
      ))}
      {built.workPos.map((position, i) => (
        <mesh
          key={works[i].id}
          ref={(mesh) => {
            workMeshes.current[i] = mesh;
          }}
          position={position}
          geometry={built.workGeometries[i]}
          material={materials.works[i]}
        />
      ))}
      {built.disciplinePos.map((position, i) => (
        <mesh key={i} position={position} geometry={built.disciplineGeometries[i]} material={materials.discipline} />
      ))}
      <points geometry={particles.flow} material={particles.flowMaterial} />
      <points geometry={particles.dust} material={particles.dustMaterial} />
    </group>
  );
}

export default function NetworkProgress({ works, progress, reduceMotion }: { works: readonly Work[]; progress: MotionValue<number>; reduceMotion: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0, 14], fov: 28 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} aria-hidden="true">
      <FitCamera />
      <hemisphereLight args={['#ffffff', '#9a9a9a', 0.6]} />
      <directionalLight position={[3, 6, 4]} intensity={2.4} />
      {/* 背后的轮廓光，让模型边缘亮起来 */}
      <directionalLight position={[-2, 1, -5]} intensity={1.6} />
      <pointLight position={[0, -3, 3]} intensity={0.8} />
      <Model works={works} progress={progress} reduceMotion={reduceMotion} />
    </Canvas>
  );
}
