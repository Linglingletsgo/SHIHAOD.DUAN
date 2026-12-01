'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Occurrence, RhizomeTerm } from '@/data/rhizome';

/*
 * 越界的根（A）：
 * - EdgeRoots：桌面端每页最多 3 条细根，从页内有跨页连接的词长到屏幕左 / 右边缘，根尖贴着边缘写着目标页。
 *   悬停根尖：根变实、显示目标片段；点击：根冲出边缘，然后跳过去。
 * - ArrivalRoot：到达新页面时，一条根从「相反的边缘、同一高度」长进来，长到目标段落里的那个词（或页面标题），停一会儿淡去。
 *   从右边出去 → 从左边进来；手机上从底部进来。发芽面板里的跳转也会留下这条根。
 */

type Data = Readonly<{ terms: Readonly<Record<string, RhizomeTerm>>; occurrences: Readonly<Record<string, readonly Occurrence[]>> }>;
export type Edge = 'left' | 'right' | 'bottom';

const ARRIVAL_KEY = 'rhizome-arrival';
const MAX_EDGE_ROOTS = 3;
const label = 'font-mono text-[10px] uppercase tracking-[0.18em]';
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 跳转前记下「从哪条边、哪个高度出去」，新页面据此长出进入的根 */
export function rememberArrival(edge: Edge, at: number, term: string) {
  try {
    sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify({ edge, at, term, from: window.location.pathname, t: Date.now() }));
  } catch {}
}

const wobble = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((h % 1000) / 1000) * 40 - 20;
};

const KIND_ORDER = { work: 0, research: 1, skill: 2 } as const;

type Target = { term: string; href: string; title: string; excerpt?: Occurrence };
type EdgeRoot = Target & { mark: HTMLElement; side: 'left' | 'right' };

/** 本页每个跨页连接的词挑一个目标（作品页优先），按目标页去重，取前 3 个 */
function pickRoots(data: Data, crossPage: ReadonlySet<string>, pathname: string): EdgeRoot[] {
  const seenHref = new Set<string>([pathname]);
  const roots: EdgeRoot[] = [];
  const marks = [...document.querySelectorAll<HTMLElement>('main [data-term]')].filter((m) => m.offsetParent);
  const seenTerm = new Set<string>();
  for (const mark of marks) {
    const term = mark.dataset.term!;
    if (seenTerm.has(term) || !crossPage.has(term)) continue;
    seenTerm.add(term);
    const info = data.terms[term];
    const candidates: Target[] = [
      ...(info?.home && !info.home.external ? [{ term, href: info.home.href, title: info.home.label }] : []),
      ...[...(data.occurrences[term] ?? [])]
        .filter((o) => o.href !== pathname)
        .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
        .map((o) => ({ term, href: `${o.href}?sprout=${encodeURIComponent(term)}#${o.anchor}`, title: o.kind === 'skill' ? `Skills · ${o.place}` : o.place, excerpt: o })),
    ];
    const pick = candidates.find((c) => !seenHref.has(c.href.split(/[?#]/)[0]));
    if (!pick) continue;
    seenHref.add(pick.href.split(/[?#]/)[0]);
    const r = mark.getBoundingClientRect();
    roots.push({ ...pick, mark, side: r.left + r.width / 2 > window.innerWidth / 2 ? 'right' : roots.length % 2 === 0 ? 'right' : 'left' });
    if (roots.length >= MAX_EDGE_ROOTS) break;
  }
  return roots;
}

export function EdgeRoots({ data, crossPage, pathname, dimmed }: { data: Data; crossPage: ReadonlySet<string>; pathname: string; dimmed: boolean }) {
  const router = useRouter();
  const [roots, setRoots] = useState<EdgeRoot[]>([]);
  const [geo, setGeo] = useState<{ d: string; tipY: number; visible: boolean }[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [wide, setWide] = useState(false);

  // 挑根（桌面端才有）
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setWide(mq.matches);
      setRoots(mq.matches ? pickRoots(data, crossPage, pathname) : []);
    };
    const t = window.setTimeout(update, 200);
    mq.addEventListener('change', update);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', update);
    };
  }, [data, crossPage, pathname]);

  // 每帧（滚动 / 缩放时）重算路径
  useLayoutEffect(() => {
    if (!roots.length) return;
    let raf = 0;
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const used: number[] = [];
      setGeo(
        roots.map((root) => {
          const r = root.mark.getBoundingClientRect();
          const visible = r.bottom > 80 && r.top < vh - 20;
          // 从词的底线出发，先贴着文字底部水平走（像下划线延长出去），到页边再转向根尖，不斜穿正文
          const sx = root.side === 'right' ? r.right + 2 : r.left - 2;
          const sy = r.bottom - 1;
          // 根尖的高度：从词的高度往外偏一点，和其他根尖错开至少 36px
          let tipY = Math.min(Math.max(sy + wobble(root.term) * 2, 96), vh - 40);
          while (used.some((u) => Math.abs(u - tipY) < 36)) tipY += 36;
          used.push(tipY);
          const ex = root.side === 'right' ? vw : 0;
          const dx = ex - sx;
          const w = wobble(root.href);
          return { d: `M ${sx} ${sy} C ${sx + dx * 0.7} ${sy + w * 0.1}, ${ex - dx * 0.12} ${tipY}, ${ex} ${tipY}`, tipY, visible };
        }),
      );
    };
    const onFrame = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onFrame, { passive: true });
    window.addEventListener('resize', onFrame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onFrame);
      window.removeEventListener('resize', onFrame);
    };
  }, [roots]);

  if (!wide || !roots.length || geo.length !== roots.length) return null;

  const go = (i: number) => {
    const root = roots[i];
    rememberArrival(root.side, geo[i].tipY, root.term);
    setLeaving(i);
    window.setTimeout(() => router.push(root.href), reduceMotion() ? 0 : 260);
  };

  return (
    <>
      <svg aria-hidden="true" className={`pointer-events-none fixed inset-0 z-[55] h-full w-full transition-opacity duration-300 ${dimmed ? 'opacity-20' : 'opacity-100'}`}>
        {roots.map((root, i) =>
          geo[i].visible ? (
            <path
              key={`${root.term}-${i}`}
              d={geo[i].d}
              pathLength={1}
              className={`rhizome-root transition-[stroke-opacity,stroke-width] duration-200 ${leaving === i ? 'rhizome-leave' : ''}`}
              fill="none"
              stroke="var(--color-brick)"
              strokeOpacity={hover === i || leaving === i ? 1 : 0.35}
              strokeWidth={hover === i || leaving === i ? 1.5 : 1}
              style={{ animationDelay: `${i * 140}ms` }}
            />
          ) : null,
        )}
      </svg>
      {roots.map((root, i) =>
        geo[i].visible ? (
          <div
            key={`${root.term}-tip-${i}`}
            className={`fixed z-[56] -translate-y-full pb-1 ${root.side === 'right' ? 'right-2 text-right' : 'left-2'} ${dimmed ? 'opacity-30' : ''}`}
            style={{ top: geo[i].tipY }}
          >
            <button
              type="button"
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => go(i)}
              className={`rhizome-tip bg-black/80 px-1 text-brick transition-opacity duration-200 ${label} ${hover === i ? 'opacity-100' : 'opacity-70'}`}
              style={{ animationDelay: `${300 + i * 140}ms` }}
            >
              {root.side === 'left' ? '← ' : ''}
              {root.title}
              {root.side === 'right' ? ' →' : ''}
            </button>
            {hover === i && root.excerpt && (
              <p className={`mt-1 w-64 border border-zinc-700 bg-black/95 p-3 text-left text-sm leading-relaxed text-zinc-300 ${root.side === 'right' ? 'ml-auto' : ''}`}>
                {root.excerpt.before}
                <span className="text-brick">{root.excerpt.match}</span>
                {root.excerpt.after}
              </p>
            )}
          </div>
        ) : null,
      )}
    </>
  );
}

/** 到达新页面：从相反的边缘长进来一条根，停一会儿淡去 */
/** 每个页面的 RhizomeScope 各自挂载一次；只在挂载时读记录（不跟着网址变化重读，否则出发页会在跳转瞬间把记录读走） */
type Arrival = { edge: Edge; at: number; term: string; from: string; t: number };

export function ArrivalRoot() {
  const [d, setD] = useState<string | null>(null);
  const [fading, setFading] = useState(false);
  // 读到的记录存在组件实例上：开发模式下副作用会执行两遍，第二遍要能复用（记录第一遍就从 sessionStorage 删掉了）
  const record = useRef<Arrival | null | undefined>(undefined);

  useEffect(() => {
    if (record.current === undefined) {
      let info: Arrival | null = null;
      try {
        info = JSON.parse(sessionStorage.getItem(ARRIVAL_KEY) ?? 'null');
      } catch {}
      // 出发的那一页不能把记录读走
      if (info && info.from !== window.location.pathname && Date.now() - info.t < 15000) {
        try {
          sessionStorage.removeItem(ARRIVAL_KEY);
        } catch {}
        record.current = info;
      } else record.current = null;
    }
    if (!record.current) return;
    const arrival = record.current;
    let raf = 0;
    const started = performance.now();
    const timers: number[] = [];
    // 等锚点滚动完成；前 1.2 秒每帧跟着目标位置更新
    const track = () => {
      const anchor = decodeURIComponent(window.location.hash.slice(1));
      const scope = (anchor && document.getElementById(anchor)) || document.querySelector('main h1');
      const mark = (scope?.querySelector<HTMLElement>(`[data-term="${CSS.escape(arrival.term)}"]`) ?? scope) as HTMLElement | null;
      if (mark) {
        const r = mark.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const w = wobble(arrival.term);
        if (arrival.edge === 'bottom') {
          const sx = Math.min(Math.max(arrival.at, 16), vw - 16);
          const ex = r.left + Math.min(r.width / 2, 40);
          const ey = r.bottom + 2;
          setD(`M ${sx} ${vh} C ${sx + w} ${vh - (vh - ey) * 0.4}, ${ex - w} ${ey + (vh - ey) * 0.3}, ${ex} ${ey}`);
        } else {
          // 从右边出去 → 从左边进来（反之亦然）
          const fromLeft = arrival.edge === 'right';
          const sx = fromLeft ? 0 : vw;
          const sy = Math.min(Math.max(arrival.at, 80), vh - 20);
          const ex = fromLeft ? r.left - 4 : r.right + 4;
          const ey = r.top + Math.min(r.height, 40) * 0.6;
          const dx = ex - sx;
          setD(`M ${sx} ${sy} C ${sx + dx * 0.4} ${sy + w}, ${ex - dx * 0.35} ${ey - w}, ${ex} ${ey}`);
        }
      }
      if (performance.now() - started < 1200) raf = requestAnimationFrame(track);
    };
    timers.push(window.setTimeout(() => (raf = requestAnimationFrame(track)), 120));
    timers.push(window.setTimeout(() => setFading(true), 3400));
    timers.push(window.setTimeout(() => setD(null), 4400));
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (!d) return null;
  return (
    <svg aria-hidden="true" className={`pointer-events-none fixed inset-0 z-[55] h-full w-full transition-opacity duration-1000 ${fading ? 'opacity-0' : 'opacity-100'}`}>
      <path d={d} pathLength={1} className="rhizome-root rhizome-arrive" fill="none" stroke="var(--color-brick)" strokeWidth={1.5} />
    </svg>
  );
}
