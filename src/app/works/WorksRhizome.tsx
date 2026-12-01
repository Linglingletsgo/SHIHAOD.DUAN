'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { DisciplineId } from '@/data/skills/types';
import CoverMedia from '@/components/CoverMedia';
import { disciplineShortName, works } from '@/data/works';
import type { WorkCovers } from '@/data/workCovers';

/*
 * 生成式根茎：作品与学科随机散布，每条「作品–学科」关系从学科长出一条根须。
 * 根须 = 被目标吸引、带噪声的随机游走，沿途随机分出会自然枯止的细根。
 *
 * 交互：
 * - 悬停作品：点亮它的根，封面跟随光标浮现
 * - 拖动节点：相连根须先隐去，松手后重新长到新位置
 * - 光标是养分：附近根须微微弯向光标，并长出会慢慢消失的细根
 */

type Active = { kind: 'work' | 'discipline'; id: string } | null;
type Pt = { x: number; y: number };
type LabelNode = { id: string; kind: 'work' | 'discipline'; label: string; x: number; y: number; w: number; h: number; font: number; importance: number };
type Rect = { x: number; y: number; w: number; h: number };
type Rootlet = { pts: Pt[]; start: number };
type Root = { key: string; work: string; discipline: DisciplineId; main: Pt[]; rootlets: Rootlet[]; born: number };
type Sprout = { pts: Pt[]; born: number };
type Particle = { root: number; s: number; v: number };
type Layout = { nodes: LabelNode[]; origin: Pt };

const GROW_SPEED = 2.4; // 每帧生长的点数
const RIPPLE = 10; // 生长波：离画面中心每远 10px，晚 1 帧出现
const SPROUT_LIFE = 170;
const MENU_HEIGHT = 72;

const disciplineIds = (Object.keys(disciplineShortName) as DisciplineId[]).filter((id) =>
  works.some((work) => work.disciplines.includes(id)),
);
const rootCount = works.reduce((sum, work) => sum + work.disciplines.length, 0);
const workById = new Map(works.map((work) => [work.id, work]));

/**
 * 封面的有机羽化遮罩：噪声扭曲的椭圆 + 模糊，边缘像墨迹一样渐隐。
 * 每个作品用自己的噪声种子，所以边缘形状各不相同，但同一个作品每次一致。
 */
/**
 * 悬停预览的羽化遮罩（SVG 噪声扭曲 + 模糊）。形状由作品数据里的 preview.shape 决定：
 * - oval：椭圆，主体在画面中间的封面用它
 * - wide：圆角矩形，几乎保留整张图，只把四周羽化掉；多张照片并排、人物贴近左右边缘的封面用它
 * 形状 + 噪声位移 + 模糊的范围必须留在画面内，否则羽化边缘会被图片的矩形边界切出直边。
 */
function featherMask(id: string, shape: 'oval' | 'wide') {
  const seed = hashString(id) % 997;
  const [displace, blur, body] =
    shape === 'wide'
      ? [8, 1.8, "<rect x='7' y='9' width='86' height='82' rx='12' ry='22' fill='white' filter='url(%23f)'/>"]
      : [14, 3, "<ellipse cx='50' cy='50' rx='36' ry='35' fill='white' filter='url(%23f)'/>"];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><filter id='f' x='-30%' y='-30%' width='160%' height='160%'><feTurbulence type='fractalNoise' baseFrequency='0.03' numOctaves='3' seed='${seed}'/><feDisplacementMap in='SourceGraphic' scale='${displace}' xChannelSelector='R' yChannelSelector='G'/><feGaussianBlur stdDeviation='${blur}'/></filter>${body}</svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E').replace(/ /g, '%20')}")`;
}
/**
 * 悬停预览的样式：
 * - frame：完整矩形封面 + 砖红色「分析框」（角标、边中刻度、扫描线、编号和尺寸读数）
 * - feather：之前的羽化遮罩（形状见 featherMask 和作品数据里的 preview.shape）
 */
const PREVIEW_STYLE: 'frame' | 'feather' = 'frame';

const coverTypeLabel = { image: 'STILL', gif: 'GIF', video: 'VIDEO' } as const;

const masks = new Map(works.map((work) => [work.id, featherMask(work.id, work.preview?.shape ?? 'oval')]));

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function textWidth(text: string, latin: number, cjk: number) {
  let w = 0;
  for (const ch of text) w += /[　-鿿]/.test(ch) ? cjk : latin;
  return w;
}

const anchor = (node: LabelNode): Pt => ({ x: node.x + 5, y: node.y + node.h / 2 });
const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** 作品标题字号：按重要程度分三级，手机上整体缩小 */
function workFont(importance: number, width: number) {
  const sizes = width < 640 ? [13, 15, 19] : [14, 19, 26];
  return sizes[importance - 1] ?? sizes[0];
}

/** 封面预览尺寸：越重要越大 */
// 羽化椭圆变小后，画面外圈是透明的，所以预览框整体放大一些，可见部分和以前差不多大
const previewSize: Record<number, { w: number; h: number }> = { 1: { w: 360, h: 250 }, 2: { w: 460, h: 320 }, 3: { w: 570, h: 400 } };

/** 最佳候选采样：每个标签取若干随机位置，选离已放置标签（和禁区）最远的那个。重要作品先放，占到更好的位置 */
function placeNodes(rand: () => number, width: number, height: number, avoid: Rect[]): LabelNode[] {
  const pad = 12;
  const workItem = (importance: number) =>
    works
      .filter((work) => work.importance === importance)
      .map((work) => {
        const font = workFont(importance, width);
        return { id: work.id, kind: 'work' as const, label: work.title, font, importance, w: textWidth(work.title, font * 0.62, font * 1.05) + 20, h: Math.round(font * 1.5) };
      });
  const items: Omit<LabelNode, 'x' | 'y'>[] = [
    ...workItem(3),
    ...workItem(2),
    ...disciplineIds.map((id) => {
      const label = (disciplineShortName[id] ?? id).toUpperCase();
      return { id, kind: 'discipline' as const, label, font: 10, importance: 0, w: textWidth(label, 7.4, 12) + 18, h: 20 };
    }),
    ...workItem(1),
  ];
  const placed: LabelNode[] = [];
  const blockers: Rect[] = avoid;
  const gap = (a: Rect, b: Rect) => {
    const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), 0);
    const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h), 0);
    if (dx === 0 && dy === 0) {
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      return -Math.min(ox, oy);
    }
    return Math.hypot(dx, dy * 1.6);
  };
  for (const item of items) {
    let best: LabelNode | null = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 60; i += 1) {
      const w = Math.min(item.w, width - pad * 2);
      const candidate = { ...item, w, x: pad + rand() * (width - pad * 2 - w), y: pad + rand() * (height - pad * 2 - item.h) };
      const others: Rect[] = [...blockers, ...placed];
      const score = others.length ? Math.min(...others.map((other) => gap(other, candidate))) : rand();
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    if (best) placed.push(best);
  }
  return placed;
}

function growPath(rand: () => number, from: Pt, to: Pt, width: number, height: number): Pt[] {
  const step = 3.2;
  const pts: Pt[] = [{ ...from }];
  let { x, y } = from;
  let angle = Math.atan2(to.y - y, to.x - x) + (rand() - 0.5) * 2.6;
  let wobble = 0;
  const restlessness = 0.3 + rand() * 0.5;
  for (let i = 0; i < 1600; i += 1) {
    const dx = to.x - x;
    const dy = to.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < step * 1.5) break;
    wobble = (wobble + (rand() - 0.5) * restlessness) * 0.9;
    let diff = Math.atan2(dy, dx) - angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    // 靠近画面边缘时被拉回目标，避免根须长出画面
    const edge = 10;
    const outside = x < edge || x > width - edge || y < edge || y > height - edge;
    const pull = outside ? 0.35 : 0.03 + 0.45 * Math.max(0, 1 - dist / 140) + i / 4000;
    angle += diff * Math.min(pull, 1) + wobble * 0.4;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    pts.push({ x, y });
  }
  pts.push({ ...to });
  return pts;
}

function growRootlet(rand: () => number, origin: Pt, angle: number, length: number, depth: number, out: Rootlet[], start: number, width: number, height: number) {
  const pts: Pt[] = [{ ...origin }];
  let { x, y } = origin;
  let a = angle;
  for (let i = 0; i < length; i += 1) {
    a += (rand() - 0.5) * 0.7;
    x += Math.cos(a) * 2.6;
    y += Math.sin(a) * 2.6;
    if (x < 2 || x > width - 2 || y < 2 || y > height - 2) break;
    pts.push({ x, y });
    if (depth < 2 && i > 3 && rand() < 0.05) {
      growRootlet(rand, { x, y }, a + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.7), Math.floor(length * 0.5), depth + 1, out, start + i, width, height);
    }
  }
  out.push({ pts, start });
}

/** 一条根：形状由 seed + 关系 + 第几次重长 决定 */
function makeRoot(seed: number, generation: number, work: string, discipline: DisciplineId, nodes: LabelNode[], width: number, height: number, born: number): Root | null {
  const a = nodes.find((node) => node.id === discipline);
  const b = nodes.find((node) => node.id === work);
  if (!a || !b) return null;
  const key = `${discipline}>${work}`;
  const rand = mulberry32(seed ^ hashString(key) ^ Math.imul(generation, 0x9e3779b1));
  const main = growPath(rand, anchor(a), anchor(b), width, height);
  const rootlets: Rootlet[] = [];
  const density = 0.015 + rand() * 0.035;
  for (let i = 8; i < main.length - 8; i += 1) {
    if (rand() > density) continue;
    const p = main[i];
    const q = main[i + 1];
    const dir = Math.atan2(q.y - p.y, q.x - p.x);
    growRootlet(rand, p, dir + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.9), 6 + Math.floor(rand() * 26), 0, rootlets, i, width, height);
  }
  return { key, work, discipline, main, rootlets, born: born + rand() * 15 };
}

function isRootActive(root: Root, active: Active) {
  if (!active) return null;
  return active.kind === 'work' ? root.work === active.id : root.discipline === active.id;
}

function isNodeRelated(node: LabelNode, active: Active) {
  if (!active) return true;
  if (node.id === active.id) return true;
  if (active.kind === 'work') return node.kind === 'discipline' && !!workById.get(active.id)?.disciplines.includes(node.id as DisciplineId);
  return node.kind === 'work' && !!workById.get(node.id)?.disciplines.includes(active.id as DisciplineId);
}

/** 光标附近的点被轻轻拉向光标 */
function bend(p: Pt, cursor: Pt, strength: number): Pt {
  if (strength <= 0.001) return p;
  const dx = cursor.x - p.x;
  const dy = cursor.y - p.y;
  const d = Math.hypot(dx, dy);
  const radius = 150;
  if (d >= radius) return p;
  const f = (1 - d / radius) ** 2 * 0.16 * strength;
  return { x: p.x + dx * f, y: p.y + dy * f };
}

export default function WorksRhizome({ covers }: { covers: WorkCovers }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const [seed, setSeed] = useState<number | null>(null);
  const [size, setSize] = useState<{ width: number; height: number; avoid: Rect[] }>({ width: 0, height: 0, avoid: [] });
  const [moves, setMoves] = useState<Record<string, Pt>>({});
  const [active, setActive] = useState<Active>(null);
  // 封面预览：visible=false 时保留内容做淡出
  const [preview, setPreviewState] = useState<{ id: string; visible: boolean } | null>(null);
  const setPreview = (id: string | null) => setPreviewState((current) => (id ? { id, visible: true } : current && { ...current, visible: false }));
  const [dragging, setDragging] = useState<string | null>(null);

  // 画布逐帧读取的可变状态（不触发 React 渲染）
  const sim = useRef({
    roots: [] as Root[],
    sprouts: [] as Sprout[],
    nodeBorn: new Map<string, number>(),
    frame: 0,
    generation: 0,
    pointer: { x: 0, y: 0, ex: 0, ey: 0, inside: false, strength: 0, lastMove: -999 },
    nodes: [] as LabelNode[],
    active: null as Active,
    dragging: null as string | null,
  });
  const drag = useRef<{ id: string; pointerX: number; pointerY: number; nodeX: number; nodeY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const layout = useMemo<Layout | null>(() => {
    if (seed === null || size.width === 0) return null;
    return {
      nodes: placeNodes(mulberry32(seed), size.width, size.height, size.avoid),
      origin: { x: size.width / 2, y: size.height / 2 }, // 从画面中心向外长出
    };
  }, [seed, size]);

  const nodes = useMemo(() => (layout ? layout.nodes.map((node) => (moves[node.id] ? { ...node, ...moves[node.id] } : node)) : []), [layout, moves]);

  useEffect(() => {
    sim.current.nodes = nodes;
    sim.current.active = active;
    sim.current.dragging = dragging;
  }, [nodes, active, dragging]);

  // seed：URL 里有 ?seed= 就用它，否则随机
  useEffect(() => {
    const fromUrl = Number.parseInt(new URLSearchParams(window.location.search).get('seed') ?? '', 16);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- seed 只能在客户端决定，避免 SSR 与随机值不一致
    setSeed(Number.isFinite(fromUrl) ? fromUrl : Math.floor(Math.random() * 0xffffff));
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = element.getBoundingClientRect();
      const avoid: Rect[] = [
        { x: 0, y: 0, w: box.width, h: MENU_HEIGHT }, // 菜单栏
        { x: 0, y: box.height - 36, w: 380, h: 36 }, // 左下角 seed 文字
      ];
      setMoves({});
      setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height), avoid });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // 新布局（首次 / 尺寸变化）：所有根从画面中心按距离依次长出
  useEffect(() => {
    if (!layout || seed === null) return;
    const s = sim.current;
    s.frame = 0;
    s.generation = 0;
    s.sprouts = [];
    s.nodeBorn = new Map(layout.nodes.map((node) => [node.id, distance(anchor(node), layout.origin) / RIPPLE]));
    s.roots = works.flatMap((work) =>
      work.disciplines.map((discipline) => {
        const disciplineNode = layout.nodes.find((node) => node.id === discipline);
        const born = disciplineNode ? distance(anchor(disciplineNode), layout.origin) / RIPPLE : 0;
        return makeRoot(seed, 0, work.id, discipline, layout.nodes, size.width, size.height, born);
      }),
    ).filter((root): root is Root => root !== null);
  }, [layout, seed, size.width, size.height]);

  // 画布循环
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || seed === null) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--color-zinc-100').trim() || '#0a0a0a';
    const brick = css.getPropertyValue('--color-brick').trim() || '#a8432a';
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = mulberry32(seed ^ 0x51f15e);
    const particles: Particle[] = Array.from({ length: 28 }, () => ({ root: 0, s: rand(), v: 0.0015 + rand() * 0.004 }));
    let raf = 0;
    let visible = true;
    const s = sim.current;

    const progressOf = (root: Root) => (animate ? Math.max(0, Math.floor((s.frame - root.born) * GROW_SPEED)) : Infinity);
    const isHidden = (root: Root) => s.dragging !== null && (root.work === s.dragging || root.discipline === s.dragging);

    const strokePath = (pts: Pt[], count: number, cursor: Pt, strength: number) => {
      if (count < 2) return;
      ctx.beginPath();
      const first = bend(pts[0], cursor, strength);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < count; i += 1) {
        const p = bend(pts[i], cursor, strength);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    };

    /** 光标是养分：从离光标最近的已长成根须上，长出一条伸向光标的细根 */
    const spawnSprout = (cursor: Pt) => {
      let best: Pt | null = null;
      let bestDistance = 110;
      for (const root of s.roots) {
        if (isHidden(root)) continue;
        const count = Math.min(root.main.length, progressOf(root));
        for (let i = 0; i < count; i += 4) {
          const d = distance(root.main[i], cursor);
          if (d < bestDistance) {
            bestDistance = d;
            best = root.main[i];
          }
        }
      }
      if (!best) return;
      const pts: Pt[] = [{ ...best }];
      let { x, y } = best;
      let angle = Math.atan2(cursor.y - y, cursor.x - x) + (rand() - 0.5) * 1.6;
      const steps = 12 + Math.floor(rand() * 22); // 约 30–90px，朝光标方向游走
      for (let i = 0; i < steps; i += 1) {
        let diff = Math.atan2(cursor.y - y, cursor.x - x) - angle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        angle += diff * 0.1 + (rand() - 0.5) * 0.45;
        x += Math.cos(angle) * 2.6;
        y += Math.sin(angle) * 2.6;
        pts.push({ x, y });
        if (Math.hypot(cursor.x - x, cursor.y - y) < 6) break; // 碰到光标就停
      }
      s.sprouts.push({ pts, born: s.frame });
      if (s.sprouts.length > 60) s.sprouts.shift();
    };

    const draw = () => {
      const current = s.active;
      const pointer = s.pointer;
      pointer.ex += (pointer.x - pointer.ex) * 0.12;
      pointer.ey += (pointer.y - pointer.ey) * 0.12;
      pointer.strength += ((animate && pointer.inside && !s.dragging ? 1 : 0) - pointer.strength) * 0.05;
      const cursor = { x: pointer.ex, y: pointer.ey };
      const strength = pointer.strength;

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      s.roots.forEach((root) => {
        if (isHidden(root)) return;
        const state = isRootActive(root, current);
        const alpha = state === null ? 0.22 : state ? 0.9 : 0.05;
        const count = Math.min(root.main.length, progressOf(root));
        ctx.strokeStyle = state ? brick : ink;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = state ? 1.2 : 0.8;
        strokePath(root.main, count, cursor, strength);
        ctx.globalAlpha = alpha * 0.6;
        ctx.lineWidth = 0.5;
        root.rootlets.forEach((rootlet) => {
          if (count <= rootlet.start) return;
          strokePath(rootlet.pts, Math.min(rootlet.pts.length, Math.floor((count - rootlet.start) * 0.7)), cursor, strength);
        });
      });

      // 养分细根（砖红）：长出 → 停留 → 淡去
      ctx.strokeStyle = brick;
      if (animate) {
        if (pointer.inside && !s.dragging && s.frame - pointer.lastMove < 20 && s.frame % 4 === 0) spawnSprout({ x: pointer.x, y: pointer.y });
        s.sprouts = s.sprouts.filter((sprout) => s.frame - sprout.born < SPROUT_LIFE);
        ctx.lineWidth = 0.8;
        s.sprouts.forEach((sprout) => {
          const age = s.frame - sprout.born;
          const n = Math.ceil(sprout.pts.length * Math.min(1, age / 30));
          ctx.globalAlpha = 0.7 * (1 - Math.max(0, (age - 70) / (SPROUT_LIFE - 70)));
          strokePath(sprout.pts, n, cursor, strength);
        });
      }

      // 节点：作品是实心点，学科是空心圈
      s.nodes.forEach((node) => {
        ctx.fillStyle = ink;
        const born = s.nodeBorn.get(node.id) ?? 0;
        const appear = animate ? Math.min(1, Math.max(0, (s.frame - born) / 20)) : 1;
        const p = anchor(node);
        ctx.globalAlpha = (isNodeRelated(node, current) ? 1 : 0.25) * appear;
        ctx.beginPath();
        if (node.kind === 'work') {
          ctx.arc(p.x, p.y, 2 + node.importance * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = brick;
          ctx.lineWidth = 1.2;
          ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // 光点沿已长成的根须，从学科流向作品
      if (animate && s.roots.length) {
        particles.forEach((particle) => {
          particle.s += particle.v;
          const root = s.roots[particle.root % s.roots.length];
          if (particle.s >= 1 || isHidden(root) || progressOf(root) < root.main.length) {
            if (particle.s >= 1) particle.s = 0;
            particle.root = Math.floor(rand() * s.roots.length);
            return;
          }
          const p = bend(root.main[Math.floor(particle.s * (root.main.length - 1))], cursor, strength);
          ctx.globalAlpha = isRootActive(root, current) === false ? 0.08 : 0.85;
          ctx.fillStyle = brick;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.globalAlpha = 1;
    };

    const loop = () => {
      if (visible) {
        draw();
        s.frame += 1;
      }
      raf = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(canvas);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [seed, size]);

  const localPoint = (event: { clientX: number; clientY: number }): Pt => {
    const box = containerRef.current?.getBoundingClientRect();
    return box ? { x: event.clientX - box.left, y: event.clientY - box.top } : { x: 0, y: 0 };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const p = localPoint(event);
    const pointer = sim.current.pointer;
    if (!pointer.inside) {
      pointer.ex = p.x;
      pointer.ey = p.y;
    }
    Object.assign(pointer, { x: p.x, y: p.y, inside: true, lastMove: sim.current.frame });
    placePreview();
  };

  // 封面跟随光标，靠近右/下边缘时换到另一侧（图片加载完尺寸变化时也重新计算）
  const placePreview = () => {
    const card = previewRef.current;
    if (!card) return;
    const { x: px, y: py } = sim.current.pointer;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    // 手机上封面可能和屏幕一样宽：左右都放不下时贴边，不超出画面
    const x = Math.min(Math.max(12, px + 20 + w > size.width ? px - 20 - w : px + 20), Math.max(12, size.width - w - 12));
    const y = py + 20 + h > size.height ? Math.max(MENU_HEIGHT, py - 20 - h) : py + 20;
    card.style.transform = `translate(${x}px, ${y}px)`;
    // 分析框的读数：封面比例 + 当前坐标（静态图经过压缩，像素尺寸不是原图的，所以显示比例）（直接写 DOM，跟着光标每帧更新也不触发重渲染）
    const media = card.querySelector('img, video') as HTMLImageElement | HTMLVideoElement | null;
    const dims = card.querySelector('[data-readout="dims"]');
    if (dims && media) {
      const nw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
      const nh = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
      if (nw && nh) dims.textContent = `${(nw / nh).toFixed(2)}:1`;
    }
    const coords = card.querySelector('[data-readout="coords"]');
    if (coords) coords.textContent = `X${String(Math.round(px)).padStart(4, '0')} Y${String(Math.round(py)).padStart(4, '0')}`;
  };

  // 点击空白处：取消高亮
  const handleBackgroundClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget || event.target === canvasRef.current) {
      setActive(null);
      setPreview(null);
    }
  };

  // 拖动节点：移动超过 5px 才算拖动，松手后相连的根须重新长出
  const dragHandlers = (node: LabelNode) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      drag.current = { id: node.id, pointerX: event.clientX, pointerY: event.clientY, nodeX: node.x, nodeY: node.y, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.id !== node.id) return;
      const dx = event.clientX - d.pointerX;
      const dy = event.clientY - d.pointerY;
      if (!d.moved && Math.hypot(dx, dy) < 5) return;
      if (!d.moved) {
        d.moved = true;
        setDragging(node.id);
        setPreview(null);
      }
      const x = Math.min(Math.max(d.nodeX + dx, 0), size.width - node.w);
      const y = Math.min(Math.max(d.nodeY + dy, MENU_HEIGHT), size.height - node.h);
      setMoves((current) => ({ ...current, [node.id]: { x, y } }));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved || seed === null) return;
      suppressClick.current = true;
      const x = Math.min(Math.max(d.nodeX + event.clientX - d.pointerX, 0), size.width - node.w);
      const y = Math.min(Math.max(d.nodeY + event.clientY - d.pointerY, MENU_HEIGHT), size.height - node.h);
      const s = sim.current;
      const placed = s.nodes.map((item) => (item.id === node.id ? { ...item, x, y } : item));
      s.generation += 1;
      s.roots = s.roots.map((root) =>
        root.work === node.id || root.discipline === node.id
          ? makeRoot(seed, s.generation, root.work, root.discipline, placed, size.width, size.height, s.frame) ?? root
          : root,
      );
      setDragging(null);
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(null);
    },
    onClickCapture: (event: MouseEvent) => {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });

  // 换了封面（触屏点击时卡片刚挂载）后按当前位置重新摆放；图片加载完 onLoad 还会再摆一次
  useLayoutEffect(() => {
    if (preview?.visible) placePreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- placePreview 每次渲染都是新函数，只在封面切换时调用
  }, [preview?.id, preview?.visible]);

  const labelDelay = (node: LabelNode) => (layout ? `${Math.round((distance(anchor(node), layout.origin) / RIPPLE) * 16.7)}ms` : '0ms');
  const previewWork = preview ? workById.get(preview.id) : undefined;

  return (
    <section aria-label="Works network">
      {/* 铺满整页：菜单栏透明浮在上方；手机上画面更高，可以往下滚 */}
      <div
        ref={containerRef}
        className={`relative h-dvh w-full overflow-hidden max-sm:h-[max(100dvh,200vw)] ${dragging ? 'cursor-grabbing select-none' : ''}`}
        onClick={handleBackgroundClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          sim.current.pointer.inside = false;
        }}
      >
        {/* 页面标题只给读屏和搜索引擎，不显示 */}
        <h1 className="sr-only">Works</h1>
        <p className="pointer-events-none absolute bottom-4 left-6 z-10 font-mono text-[10px] text-zinc-600 md:left-10">
          seed {seed === null ? '······' : `0x${seed.toString(16).padStart(6, '0')}`} · {works.length} works · {disciplineIds.length} disciplines · {rootCount} roots
        </p>
        <canvas ref={canvasRef} className="absolute inset-0 w-full" aria-hidden="true" />

        {nodes.map((node) => {
          const dim = !isNodeRelated(node, active);
          const position = { left: node.x, top: node.y, height: node.h, maxWidth: node.w, ...(node.kind === 'work' ? { fontSize: node.font, paddingLeft: 8 + node.importance * 2 } : {}) };
          const fadeIn = { animationDelay: labelDelay(node) };
          if (node.kind === 'discipline') {
            const selected = active?.kind === 'discipline' && active.id === node.id;
            return (
              <button
                key={`${seed}-${node.id}`}
                type="button"
                aria-pressed={selected}
                {...dragHandlers(node)}
                onClick={() => setActive(selected ? null : { kind: 'discipline', id: node.id })}
                onPointerEnter={(event) => event.pointerType === 'mouse' && !dragging && setActive({ kind: 'discipline', id: node.id })}
                onPointerLeave={(event) => event.pointerType === 'mouse' && !dragging && setActive((current) => (current?.kind === 'discipline' && current.id === node.id ? null : current))}
                className={`absolute flex touch-none items-center whitespace-nowrap pl-3 font-mono text-[10px] uppercase tracking-widest text-brick transition-opacity duration-300 ${dragging === node.id ? 'cursor-grabbing' : 'cursor-grab'} ${dim ? 'opacity-25' : 'opacity-100'}`}
                style={position}
              >
                <span className="rhizome-fade-in truncate" style={fadeIn}>{node.label}</span>
              </button>
            );
          }
          const work = workById.get(node.id);
          if (!work) return null;
          const isActive = active?.kind === 'work' && active.id === node.id;
          const workProps = {
            ...dragHandlers(node),
            className: `absolute flex touch-none items-center whitespace-nowrap pl-3 font-medium leading-none text-zinc-100 transition-opacity duration-300 hover:underline focus-visible:underline focus-visible:outline-none ${dragging === node.id ? 'cursor-grabbing' : ''} ${dim ? 'opacity-25' : 'opacity-100'}`,
            style: position,
            onPointerEnter: (event: PointerEvent<HTMLElement>) => {
              if (event.pointerType !== 'mouse' || dragging) return;
              setActive({ kind: 'work', id: node.id });
              if (covers[work.id]) setPreview(node.id);
            },
            onPointerLeave: (event: PointerEvent<HTMLElement>) => {
              if (event.pointerType !== 'mouse' || dragging) return;
              setActive((current) => (current?.kind === 'work' && current.id === node.id ? null : current));
              setPreview(null);
            },
            onFocus: () => setActive({ kind: 'work', id: node.id }),
            onBlur: () => setActive(null),
            // 触屏：第一次点先点亮根须、在点的位置显示封面（和鼠标悬停一样），第二次点才进入作品
            onClick: (event: MouseEvent) => {
              if (!isActive && window.matchMedia('(hover: none)').matches) {
                event.preventDefault();
                setActive({ kind: 'work', id: node.id });
                const p = localPoint(event);
                Object.assign(sim.current.pointer, { x: p.x, y: p.y, ex: p.x, ey: p.y });
                setPreview(covers[work.id] ? node.id : null);
              }
            },
          };
          const inner = <span className="rhizome-fade-in truncate" style={fadeIn}>{work.title}</span>;
          return work.external ? (
            <a key={`${seed}-${node.id}`} href={work.href} target="_blank" rel="noopener noreferrer" {...workProps}>
              {inner}
            </a>
          ) : (
            <Link key={`${seed}-${node.id}`} href={work.href} {...workProps}>
              {inner}
            </Link>
          );
        })}

        {/* 悬停作品时跟随光标的封面 */}
        <div
          ref={previewRef}
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 z-20 ${PREVIEW_STYLE === 'feather' ? 'mix-blend-multiply' : ''}`}
        >
          {previewWork && covers[previewWork.id] && (() => {
            const cover = covers[previewWork.id];
            const media = (
              <CoverMedia
                key={previewWork.id}
                cover={cover}
                alt=""
                sizes="570px"
                className="block h-auto w-auto"
                style={{
                  maxWidth: Math.min(previewSize[previewWork.importance].w, size.width - 40),
                  maxHeight: previewSize[previewWork.importance].h,
                  // 个性化截取：以 (x, y) 为中心放大，放大后超出的部分被裁掉
                  transform: `scale(${previewWork.preview?.zoom ?? 1})`,
                  transformOrigin: `${(previewWork.preview?.x ?? 0.5) * 100}% ${(previewWork.preview?.y ?? 0.5) * 100}%`,
                }}
                onLoad={placePreview}
              />
            );
            const appear = `w-fit transition-[opacity,scale] duration-500 ease-out ${preview?.visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`;

            if (PREVIEW_STYLE === 'feather') {
              return (
                <div
                  className={appear}
                  style={{ maskImage: masks.get(previewWork.id), WebkitMaskImage: masks.get(previewWork.id), maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}
                >
                  {media}
                </div>
              );
            }

            // 分析框：外框 + 四角加粗角标 + 四边中点刻度 + 一次性扫描线 + 上下读数
            const number = String(works.findIndex((work) => work.id === previewWork.id) + 1).padStart(2, '0');
            const corner = 'absolute h-3.5 w-3.5 border-brick';
            const tick = 'absolute bg-brick';
            return (
              <div className={appear}>
                {/* w-0 min-w-full：读数行跟随图片宽度，不会把框撑宽 */}
                <p className="mb-1.5 flex w-0 min-w-full justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-brick">
                  <span className="shrink-0">■ {number} / {previewWork.id}</span>
                  <span className="truncate text-right">{previewWork.disciplines.map((id) => disciplineShortName[id]).join(' · ')}</span>
                </p>
                <div className="relative p-1.5">
                  <span className="absolute inset-0 border border-brick/60" />
                  <span className={`${corner} -left-px -top-px border-l-2 border-t-2`} />
                  <span className={`${corner} -right-px -top-px border-r-2 border-t-2`} />
                  <span className={`${corner} -bottom-px -left-px border-b-2 border-l-2`} />
                  <span className={`${corner} -bottom-px -right-px border-b-2 border-r-2`} />
                  <span className={`${tick} -top-1.5 left-1/2 h-1.5 w-px`} />
                  <span className={`${tick} -bottom-1.5 left-1/2 h-1.5 w-px`} />
                  <span className={`${tick} -left-1.5 top-1/2 h-px w-1.5`} />
                  <span className={`${tick} -right-1.5 top-1/2 h-px w-1.5`} />
                  <div className="relative overflow-hidden">
                    {media}
                    {/* 出现时扫过一次的扫描线 */}
                    <motion.span
                      key={`${previewWork.id}-scan`}
                      className="absolute inset-x-0 h-px bg-brick shadow-[0_0_8px_1px_rgba(168,67,42,0.6)]"
                      initial={{ top: '0%', opacity: 0 }}
                      animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                      transition={{ duration: 1.1, ease: 'easeInOut' }}
                    />
                  </div>
                </div>
                <p className="mt-1.5 flex w-0 min-w-full justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-brick/80">
                  <span>
                    <span data-readout="dims">····:1</span> · {coverTypeLabel[cover.type]}
                  </span>
                  <span data-readout="coords" />
                </p>
              </div>
            );
          })()}
        </div>
      </div>
    </section>
  );
}
