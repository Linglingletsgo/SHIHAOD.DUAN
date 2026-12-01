import Link from 'next/link';
import type { ReactNode } from 'react';
import { Sprouted } from '@/components/rhizome/Sprouted';
import { passageText } from '@/data/rhizome';
import { disciplineShortName, works, type Work } from '@/data/works';

/*
 * 作品详情页的共用版式（2026-12 按当前设计系统统一）：
 * - WorkMain：页面外框（浅灰纸面、和 About / 技能页一样的边距）
 * - WorkHeader：砖红读数（编号 / id / 学科，取自 src/data/works.ts）+ 等宽大标题 + 一句话说明 + 简介
 * - WorkSection：等宽小标签 + 细分隔线的分节
 * - Credits：演职员表
 * - WorkFooter：返回作品页 + 下一个作品
 * 不做进场动画和花哨悬停；砖红只用在学科读数这类「活的」东西上。
 */

const pad = (n: number) => String(n).padStart(2, '0');
const label = 'font-mono text-[10px] uppercase tracking-[0.18em]';

export function WorkMain({ children, width = 'max-w-5xl' }: { children: ReactNode; width?: string }) {
  return (
    <main className="min-h-screen bg-black px-6 pb-24 pt-12 text-zinc-100 md:px-10 md:pt-20">
      <div className={`mx-auto ${width}`}>{children}</div>
    </main>
  );
}

export function workById(id: string): { work: Work; index: number } | undefined {
  const index = works.findIndex((work) => work.id === id);
  return index === -1 ? undefined : { work: works[index], index };
}

/** 页头。传 id 时读数和标题取自作品数据；不是作品的页面（论文、404）用 eyebrow 自己写读数 */
export function WorkHeader({
  id,
  title,
  eyebrow,
  subtitle,
  titleClassName = 'text-4xl md:text-6xl',
  children,
}: {
  id?: string;
  title?: ReactNode;
  eyebrow?: ReactNode;
  /** 标题下一行的说明；默认用作品数据里的 summary */
  subtitle?: ReactNode;
  titleClassName?: string;
  /** 简介段落 */
  children?: ReactNode;
}) {
  const found = id ? workById(id) : undefined;
  const sub = subtitle ?? found?.work.summary;
  return (
    <header className="mb-12">
      {found ? (
        <p className={`mb-5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-brick ${label}`}>
          <span>■ {pad(found.index + 1)} / {found.work.id}</span>
          <span>{found.work.disciplines.map((d) => disciplineShortName[d] ?? d).join(' · ')}</span>
        </p>
      ) : (
        eyebrow && <p className={`mb-5 text-zinc-500 ${label}`}>{eyebrow}</p>
      )}
      <h1 className={`font-mono font-bold tracking-tight ${titleClassName}`}>{title ?? found?.work.title}</h1>
      {sub &&
        (found && typeof sub === 'string' && passageText(`summary-${found.work.id}`) ? (
          <p id="summary" data-passage className="mt-4 text-lg text-zinc-400">
            <Sprouted text={sub} />
          </p>
        ) : (
          <p className="mt-4 text-lg text-zinc-400">{sub}</p>
        ))}
      {children && <div className="mt-8 max-w-3xl space-y-4 text-lg leading-relaxed text-zinc-300">{children}</div>}
    </header>
  );
}

export function WorkSection({ label: name, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-16 border-t border-zinc-800 pt-6 ${className}`}>
      <h2 className={`mb-6 text-zinc-500 ${label}`}>{name}</h2>
      {children}
    </section>
  );
}

export function Credits({ items }: { items: readonly (readonly string[])[] }) {
  return (
    <dl className="space-y-3">
      {items.map(([role, name]) => (
        <div key={role} className="grid gap-1 sm:grid-cols-[14rem_1fr] sm:gap-8">
          <dt className={`text-zinc-500 sm:pt-1 ${label}`}>{role}</dt>
          <dd className="text-zinc-200">{name}</dd>
        </div>
      ))}
    </dl>
  );
}

function WorkLink({ work, className, children }: { work: Work; className: string; children: ReactNode }) {
  return work.external ? (
    <a href={work.href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={work.href} className={className}>
      {children}
    </Link>
  );
}

/** 页脚：返回作品页 + 按作品数据顺序的下一个作品 */
export function WorkFooter({ id }: { id?: string }) {
  const found = id ? workById(id) : undefined;
  const next = found ? works[(found.index + 1) % works.length] : undefined;
  const link = 'text-zinc-500 transition-colors hover:text-zinc-100';
  return (
    <nav aria-label="Works" className={`mt-24 flex flex-wrap justify-between gap-4 border-t border-zinc-800 pt-6 ${label}`}>
      <Link href="/works" className={link}>
        ← All works
      </Link>
      {next && (
        <WorkLink work={next} className={`${link} text-right`}>
          Next · {next.title} {next.external ? '↗' : '→'}
        </WorkLink>
      )}
    </nav>
  );
}
