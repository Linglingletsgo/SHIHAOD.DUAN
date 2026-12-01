'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Occurrence, RhizomeTerm } from '@/data/rhizome';
import { ArrivalRoot, EdgeRoots, rememberArrival } from './RhizomeEdges';

/*
 * 文中发芽的客户端部分：
 * - SproutMark：正文里有连接的词（虚线下划线 + 砖红小圆圈）。鼠标悬停 / 轻点 / 回车打开。
 * - 面板：列出这个词在全站其他地方的出现位置（片段 + 所在页面），跨页面的排前面。
 * - 根须：从词长出一根主根，到面板旁分叉，连到每个片段。
 * - 点片段：跳到那一页的那一段（?sprout=词#锚点），目标段落闪一下，词标成砖红。
 */

type Data = Readonly<{ terms: Readonly<Record<string, RhizomeTerm>>; occurrences: Readonly<Record<string, readonly Occurrence[]>> }>;
type Active = { term: string; el: HTMLElement; pinned: boolean };
type Ctx = {
  data: Data;
  /** 能连到别的页面的词（标砖红 ○）；只在本页内部连接的词只有淡淡的虚线 */
  crossPage: ReadonlySet<string>;
  /** 每个词在本页第一次出现的那个标记（只有它显示下划线；后面的出现保持普通文字，但仍能被目标高亮） */
  primary: ReadonlySet<string> | null;
  active: Active | null;
  openSoon: (term: string, el: HTMLElement) => void;
  toggle: (term: string, el: HTMLElement) => void;
  closeSoon: () => void;
  cancelClose: () => void;
};

const RhizomeContext = createContext<Ctx | null>(null);

const MAX_ITEMS = 6;
const PANEL_W = 320;
const label = 'font-mono text-[10px] uppercase tracking-[0.18em]';
const KIND_LABEL = { work: 'Work', skill: 'Skill', research: 'Research' } as const;

/** 词条按字符串算一个固定的小摆动，让每个词的根形状不同但每次都一样 */
const wobble = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((h % 1000) / 1000) * 28 - 14;
};

/** 在目标页面上：段落闪一下，词标成砖红 */
function highlightTarget(anchor: string, term: string | null) {
  const el = document.getElementById(anchor);
  if (!el) return;
  el.classList.remove('sprout-target');
  void el.offsetWidth; // 让动画重新开始
  el.classList.add('sprout-target');
  document.querySelectorAll('.sprout-hit').forEach((m) => m.classList.remove('sprout-hit'));
  if (term) el.querySelectorAll(`[data-term="${CSS.escape(term)}"]`).forEach((m) => m.classList.add('sprout-hit'));
}

export function RhizomeProvider({ data, children }: { data: Data; children: ReactNode }) {
  const pathname = usePathname();
  const [active, setActive] = useState<Active | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);

  const cancelClose = useCallback(() => window.clearTimeout(closeTimer.current), []);
  const closeSoon = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setActive((a) => (a?.pinned ? a : null)), 280);
  }, []);
  const openSoon = useCallback((term: string, el: HTMLElement) => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => setActive((a) => (a?.pinned ? a : { term, el, pinned: false })), 120);
  }, []);
  const toggle = useCallback((term: string, el: HTMLElement) => {
    window.clearTimeout(openTimer.current);
    setActive((a) => (a && a.el === el && a.pinned ? null : { term, el, pinned: true }));
  }, []);

  // 到达页面时处理 ?sprout=…#锚点
  useEffect(() => {
    const apply = () => {
      const anchor = decodeURIComponent(window.location.hash.slice(1));
      if (anchor) highlightTarget(anchor, new URLSearchParams(window.location.search).get('sprout'));
    };
    const t = window.setTimeout(apply, 60);
    window.addEventListener('hashchange', apply);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('hashchange', apply);
    };
  }, [pathname]);

  // Esc 关闭；点面板和词以外的地方关闭
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setActive(null);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (!target.closest('[data-rhizome-panel]') && !target.closest('[data-term]')) setActive(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [active]);

  const crossPage = useMemo(
    () => new Set(Object.values(data.terms).filter((t) => (t.home && t.home.href !== pathname) || (data.occurrences[t.id] ?? []).some((o) => o.href !== pathname)).map((t) => t.id)),
    [data, pathname],
  );
  // 找出每个词在页面上第一次出现的标记（按文档顺序；语言切换后隐藏的那一份不算）
  const [primary, setPrimary] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const compute = () => {
      const first = new Map<string, string>();
      document.querySelectorAll<HTMLElement>('main [data-term]').forEach((m) => {
        if (!m.offsetParent || !m.dataset.markId) return;
        if (!first.has(m.dataset.term!)) first.set(m.dataset.term!, m.dataset.markId);
      });
      setPrimary(new Set(first.values()));
    };
    const t = window.setTimeout(compute, 0);
    // 技能页切换语言 / 筛选学科后重新算
    const observer = new MutationObserver(() => window.setTimeout(compute, 0));
    const shell = document.querySelector('.skills-language-shell');
    if (shell) observer.observe(shell, { attributes: true, attributeFilter: ['data-locale', 'data-discipline'] });
    return () => {
      window.clearTimeout(t);
      observer.disconnect();
    };
  }, [pathname]);

  const value = useMemo(() => ({ data, crossPage, primary, active, openSoon, toggle, closeSoon, cancelClose }), [data, crossPage, primary, active, openSoon, toggle, closeSoon, cancelClose]);
  return (
    <RhizomeContext value={value}>
      {children}
      <EdgeRoots data={data} crossPage={crossPage} pathname={pathname} dimmed={active !== null} />
      <ArrivalRoot />
      {active && <SproutPanel key={`${active.term}-${active.el.dataset.markId}`} active={active} data={data} pathname={pathname} onClose={() => setActive(null)} onEnter={cancelClose} onLeave={closeSoon} />}
    </RhizomeContext>
  );
}

/** 正文里一个可以发芽的词。没有外层 RhizomeProvider 时按普通文字显示 */
export function SproutMark({ term, children }: { term: string; children: ReactNode }) {
  const ctx = useContext(RhizomeContext);
  const ref = useRef<HTMLButtonElement>(null);
  const id = useId();
  if (!ctx || !ctx.data.terms[term]) return <>{children}</>;
  const isActive = ctx.active?.el.dataset.markId === id;
  const cross = ctx.crossPage.has(term);
  // 同一个词在本页的后续出现：普通文字（保留 data-term 供目标高亮）
  if (ctx.primary && !ctx.primary.has(id) && !isActive) {
    return (
      <span data-term={term} data-mark-id={id}>
        {children}
      </span>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      data-term={term}
      data-mark-id={id}
      aria-expanded={isActive}
      aria-haspopup="dialog"
      onPointerEnter={(e) => e.pointerType === 'mouse' && ref.current && ctx.openSoon(term, ref.current)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && ctx.closeSoon()}
      onClick={() => ref.current && ctx.toggle(term, ref.current)}
      className={`sprout-mark inline cursor-pointer text-left underline underline-offset-4 transition-colors hover:decoration-brick ${isActive ? 'decoration-brick decoration-solid' : cross ? 'decoration-brick/60 decoration-dotted' : 'decoration-zinc-600 decoration-dotted'}`}
    >
      {children}
      {(cross || isActive) && (
        <span aria-hidden="true" className="ml-px align-super text-[0.55em] leading-none text-brick">
          {isActive ? '●' : '○'}
        </span>
      )}
    </button>
  );
}

type Item =
  | { type: 'home'; key: string; href: string; place: string; external?: boolean }
  | { type: 'occurrence'; key: string; samePage: boolean; occ: Occurrence };

function SproutPanel({ active, data, pathname, onClose, onEnter, onLeave }: { active: Active; data: Data; pathname: string; onClose: () => void; onEnter: () => void; onLeave: () => void }) {
  const term = data.terms[active.term];
  const panelRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [layout, setLayout] = useState<{ left: number; top: number; mobile: boolean; trunk: string; branches: string[]; junction: [number, number] } | null>(null);

  // 面板里的条目：词自己的作品页 → 其他页面 → 本页其他段落；去掉词所在的这一段
  const { items, total } = useMemo((): { items: Item[]; total: number } => {
    const ownPassage = active.el.closest('[data-passage]')?.id;
    const seen = new Set<string>();
    const occ = (data.occurrences[active.term] ?? [])
      .filter((o) => !(o.href === pathname && o.anchor === ownPassage))
      .filter((o) => {
        const k = `${o.href}#${o.anchor}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .map((o): Item => ({ type: 'occurrence', key: `${o.href}#${o.anchor}`, samePage: o.href === pathname, occ: o }))
      .sort((a, b) => Number(a.type === 'occurrence' && a.samePage) - Number(b.type === 'occurrence' && b.samePage));
    const home: Item[] = term?.home && term.home.href !== pathname ? [{ type: 'home', key: `home-${term.home.href}`, href: term.home.href, place: term.home.label, external: term.home.external }] : [];
    const all = [...home, ...occ];
    return { items: all.slice(0, MAX_ITEMS), total: all.length };
  }, [active, data, pathname, term]);

  // 量出词、面板、每个条目的位置，画根须；滚动 / 缩放时重新算
  useLayoutEffect(() => {
    let raf = 0;
    const measure = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mark = active.el.getBoundingClientRect();
      if (mark.bottom < 0 || mark.top > vh) {
        onClose();
        return;
      }
      const mobile = vw < 768;
      const w = mobile ? vw : Math.min(PANEL_W, vw - 48);
      const h = panel.offsetHeight;
      const w0 = wobble(active.term);
      if (mobile) {
        // 底部面板最多 60% 屏高（第一次测量时还没加上这个限制，所以按上限算）
        const top = vh - Math.min(h, vh * 0.6);
        const sx = mark.left + mark.width / 2;
        const sy = mark.bottom + 2;
        const ey = top - 1;
        setLayout({ left: 0, top, mobile, trunk: `M ${sx} ${sy} C ${sx + w0} ${sy + (ey - sy) * 0.35}, ${sx - w0} ${sy + (ey - sy) * 0.7}, ${sx} ${ey}`, branches: [], junction: [sx, ey] });
        return;
      }
      const toRight = mark.left + mark.width / 2 < vw / 2;
      const left = toRight ? vw - w - 24 : 24;
      const top = Math.min(Math.max(mark.top - 48, 80), vh - h - 16);
      const edge = toRight ? left : left + w;
      const dir = toRight ? 1 : -1;
      const sx = toRight ? mark.right + 2 : mark.left - 2;
      const sy = mark.top + mark.height * 0.7;
      // 条目相对面板顶部的偏移 + 面板的目标位置（不依赖面板当前在哪，第一次测量时它还没移过去）
      const panelTop = panel.getBoundingClientRect().top;
      const rows = itemRefs.current.filter(Boolean).map((li) => {
        const r = li!.getBoundingClientRect();
        return top + (r.top - panelTop) + Math.min(r.height / 2, 14);
      });
      const jx = edge - dir * 40;
      const jy = rows.length ? Math.min(Math.max(sy, rows[0]), rows[rows.length - 1]) : top + 24;
      const dx = jx - sx;
      const trunk = `M ${sx} ${sy} C ${sx + dx * 0.45} ${sy + w0}, ${jx - dx * 0.35} ${jy - w0}, ${jx} ${jy}`;
      const branches = rows.map((ry, i) => {
        const bx = edge - dir * 2;
        const bend = wobble(`${active.term}${i}`) * 0.4;
        return `M ${jx} ${jy} C ${jx + dir * 14} ${jy + bend}, ${bx - dir * 18} ${ry - bend}, ${bx} ${ry}`;
      });
      setLayout({ left, top, mobile, trunk, branches, junction: [jx, jy] });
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
  }, [active, items.length, onClose]);

  if (!term) return null;
  // 技能页切到中文时，片段和位置名用中文
  const zh = document.querySelector('.skills-language-shell')?.getAttribute('data-locale') === 'zh';
  /** 跳到别的页面前记下出口：面板在右边就是从右边出去，手机上从底部 */
  const leaveFrom = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (layout?.mobile) rememberArrival('bottom', e.clientX || r.left + r.width / 2, active.term);
    else rememberArrival(r.left + r.width / 2 > window.innerWidth / 2 ? 'right' : 'left', r.top + Math.min(r.height / 2, 14), active.term);
  };
  const linkTo = (o: Occurrence) => `${o.href}?sprout=${encodeURIComponent(active.term)}#${o.anchor}`;

  return (
    <>
      {layout && (
        <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] h-full w-full overflow-visible">
          <path d={layout.trunk} pathLength={1} className="rhizome-root" fill="none" stroke="var(--color-brick)" strokeWidth={1.25} />
          {layout.branches.map((d, i) => (
            <path key={i} d={d} pathLength={1} className="rhizome-root" style={{ animationDelay: `${320 + i * 60}ms` }} fill="none" stroke="var(--color-brick)" strokeWidth={1} />
          ))}
          <circle cx={layout.junction[0]} cy={layout.junction[1]} r={2.5} fill="var(--color-brick)" className="rhizome-node" />
        </svg>
      )}
      <div
        ref={panelRef}
        data-rhizome-panel
        role="dialog"
        aria-label={`Connections: ${term.label}`}
        onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !active.pinned && onLeave()}
        style={layout ? { left: layout.left, top: layout.top, width: layout.mobile ? '100%' : Math.min(PANEL_W, window.innerWidth - 48) } : { visibility: 'hidden', left: 0, top: 0, width: PANEL_W }}
        className={`fixed z-[61] border border-zinc-700 bg-black/95 p-4 backdrop-blur-sm ${layout?.mobile ? 'max-h-[60vh] overflow-y-auto border-x-0 border-b-0 pb-8' : ''}`}
      >
        <p className={`mb-4 flex items-baseline justify-between gap-3 ${label}`}>
          <span className="truncate text-brick">● {term.label}</span>
          <span className="flex shrink-0 gap-3 text-zinc-500">
            {total} {total === 1 ? 'link' : 'links'}
            {(active.pinned || layout?.mobile) && (
              <button type="button" onClick={onClose} className="uppercase transition-colors hover:text-zinc-100" aria-label="Close">
                ×
              </button>
            )}
          </span>
        </p>
        <ol className="space-y-4">
          {items.map((item, i) => (
            <li key={item.key} ref={(el) => { itemRefs.current[i] = el; }}>
              {item.type === 'home' ? (
                item.external ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className="group block">
                    <span className={`block text-zinc-500 ${label}`}>■ Work · {item.place}</span>
                    <span className="text-sm text-zinc-200 group-hover:underline">Open the work ↗</span>
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      leaveFrom(e);
                      onClose();
                    }}
                    className="group block"
                  >
                    <span className={`block text-zinc-500 ${label}`}>■ Work · {item.place}</span>
                    <span className="text-sm text-zinc-200 group-hover:underline">Open the work →</span>
                  </Link>
                )
              ) : (
                <Link
                  href={linkTo(item.occ)}
                  scroll={!item.samePage}
                  onClick={(e) => {
                    if (!item.samePage) leaveFrom(e);
                    onClose();
                    if (item.samePage) {
                      e.preventDefault();
                      window.history.pushState(null, '', linkTo(item.occ));
                      document.getElementById(item.occ.anchor)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
                      highlightTarget(item.occ.anchor, active.term);
                    }
                  }}
                  className="group block"
                >
                  <span className={`block text-zinc-500 ${label}`}>
                    ■ {KIND_LABEL[item.occ.kind]} · {(zh && item.occ.placeZh) || item.occ.place}
                    {item.samePage ? ' · this page' : ''}
                  </span>
                  <span className="text-sm leading-relaxed text-zinc-300 group-hover:text-zinc-100">
                    {(zh && item.occ.zh ? item.occ.zh : item.occ).before}
                    <span className="text-brick">{(zh && item.occ.zh ? item.occ.zh : item.occ).match}</span>
                    {(zh && item.occ.zh ? item.occ.zh : item.occ).after}
                  </span>
                </Link>
              )}
            </li>
          ))}
        </ol>
        {total > items.length && <p className={`mt-4 text-zinc-500 ${label}`}>+ {total - items.length} more</p>}
      </div>
    </>
  );
}
