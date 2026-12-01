'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import CoverMedia from '@/components/CoverMedia';
import { disciplineShortName, works, type Work } from '@/data/works';
import type { Cover, WorkCovers } from '@/data/workCovers';

/** 开场轮播：每张停留多久、交叉淡化多久（毫秒） */
const OPENING_HOLD = 6000;
const OPENING_FADE = 1600;

/** 自我介绍的补充文案（待补充）：每个字符串是一段 */
const introCopy: string[] = [];

/** 首页只展示最重要（importance 3）的作品 */
const featuredWorks = works.filter((work) => work.importance === 3);

// 3D 根茎网进度条只在浏览器里渲染
const NetworkProgress = dynamic(() => import('./NetworkProgress'), { ssr: false });

/**
 * 开场背景：public/images/opening/ 里的图片随机顺序轮播，交叉淡化，每张带一点缓慢推近。
 * 顺序在浏览器里打乱（服务器渲染时还没有图，挂载后淡入，避免水合不一致）。
 * 减少动态效果时只随机显示一张，不轮播。
 */
function OpeningCarousel({ images }: { images: string[] }) {
  const reduceMotion = useReducedMotion() ?? false;
  const [order, setOrder] = useState<string[] | null>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const shuffled = [...images];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 随机顺序只能在浏览器里决定
    setOrder(shuffled);
  }, [images]);

  useEffect(() => {
    if (!order || order.length < 2 || reduceMotion) return;
    const timer = window.setInterval(() => setCurrent((i) => (i + 1) % order.length), OPENING_HOLD);
    return () => window.clearInterval(timer);
  }, [order, reduceMotion]);

  if (!order) return null;
  return (
    <>
      {order.map((src, i) => {
        const active = i === current;
        // 上一张在淡出时保持推近后的大小，完全看不见之后才（瞬间）复位
        const previous = i === (current - 1 + order.length) % order.length;
        // 只加载当前和下一张，其余等轮到时再加载
        const near = active || i === (current + 1) % order.length;
        if (!near && i > current) return null;
        return (
          <div
            key={src}
            className="absolute inset-0 transition-opacity ease-in-out"
            style={{ opacity: active ? 1 : 0, transitionDuration: `${OPENING_FADE}ms` }}
          >
            <Image
              src={src}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              className="object-cover transition-transform ease-linear"
              style={{
                transform: (active || previous) && !reduceMotion ? 'scale(1.06)' : 'scale(1)',
                transitionDuration: active ? `${OPENING_HOLD + OPENING_FADE}ms` : '0ms',
              }}
            />
          </div>
        );
      })}
    </>
  );
}

/** 作品区：上下滚动的作品，加右下角的 3D 根茎网进度条 */
function WorksWithRoot({ covers }: { covers: WorkCovers }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  // 进度：第一个作品到达屏幕中央 = 0，最后一个作品离开屏幕中央 = 1
  const { scrollYProgress: progress } = useScroll({ target: ref, offset: ['start center', 'end center'] });
  // 只在作品区域显示，开场和结尾淡出
  const { scrollYProgress: presence } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const opacity = useTransform(presence, [0, 0.08, 0.92, 1], [0, 1, 1, 0]);
  // 当前作品序号（0 起）
  const current = useTransform(progress, (v) => Math.min(featuredWorks.length - 1, Math.max(0, Math.floor(v * featuredWorks.length))));
  const [currentIndex, setCurrentIndex] = useState(0);
  useMotionValueEvent(current, 'change', (v) => setCurrentIndex(v));

  return (
    <div ref={ref} className="relative">
      {/* 右侧贯穿全屏高度的 3D 根茎进度条，画布右边伸出屏幕一截（出画）；点击进入作品页 */}
      <motion.div style={{ opacity }} className="fixed inset-y-0 -right-12 z-10 w-44 [mask-image:linear-gradient(to_right,transparent,black_22%)] sm:w-52 lg:-right-6 lg:w-80">
        <Link href="/works" aria-label="All works" className="group absolute inset-0">
          <NetworkProgress works={featuredWorks} progress={progress} reduceMotion={reduceMotion} />
          <p className="absolute bottom-3 right-12 font-mono text-[10px] tracking-widest text-zinc-500 transition-colors group-hover:text-brick lg:right-10">
            {String(currentIndex + 1).padStart(2, '0')} / {String(featuredWorks.length).padStart(2, '0')}
          </p>
        </Link>
      </motion.div>
      {featuredWorks.map((work, index) => (
        <WorkSection key={work.id} work={work} index={index} cover={covers[work.id]} />
      ))}
    </div>
  );
}

function WorkLink({ work, className, children }: { work: Work; className?: string; children: React.ReactNode }) {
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

/**
 * 单个作品：一屏一个，纯上下滚动。
 * 背景是同一张图的模糊放大版，铺满整屏；清晰的原图完整显示（不裁切）、尽量大地放在中间。
 * 这样整屏都被作品的颜色占满，但原图不会被放大到超出它自身的分辨率。
 */
function WorkSection({ work, index, cover }: { work: Work; index: number; cover?: Cover }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], reduceMotion ? [1, 1, 1] : [0.9, 1, 0.95]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], reduceMotion ? [1.15, 1.15] : [1.25, 1.1]);
  const captionOpacity = useTransform(scrollYProgress, [0.3, 0.45, 0.55, 0.7], [0, 1, 1, 0]);

  return (
    <section ref={ref} className="relative h-dvh overflow-hidden" aria-label={work.title}>
      {/* 模糊背景：只取颜色和氛围，所以用很小的尺寸加载 */}
      {cover && (
        <motion.div style={{ scale: backdropScale }} className="absolute inset-0" aria-hidden>
          <CoverMedia cover={cover} alt="" still fill sizes="25vw" quality={50} className="object-cover opacity-70 blur-3xl saturate-150" />
        </motion.div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent" />

      {/* 清晰原图：右侧让出进度条，上方让出菜单，下方让出标题 */}
      <div className="absolute inset-0 pb-24 pl-4 pr-16 pt-20 sm:pr-32 lg:pb-28 lg:pl-10 lg:pr-56">
        <motion.div style={{ scale }} className="relative h-full w-full">
          <WorkLink work={work} className="group absolute inset-0 block">
            {cover && (
            <CoverMedia
              cover={cover}
              alt={work.title}
              fill
              priority={index === 0}
              quality={90}
              sizes="(min-width: 1024px) 80vw, 85vw"
              className="object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.35)] transition duration-700 group-hover:scale-[1.015]"
            />
            )}
          </WorkLink>
        </motion.div>
      </div>

      <motion.div
        style={{ opacity: captionOpacity }}
        className="absolute inset-x-0 bottom-0 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-8 pl-6 pr-20 font-mono sm:pr-40 lg:pb-10 lg:pl-10 lg:pr-64"
      >
        <div className="flex items-baseline gap-4">
          <span className="text-xs text-zinc-500">
            {String(index + 1).padStart(2, '0')} / {String(featuredWorks.length).padStart(2, '0')}
          </span>
          <WorkLink work={work} className="text-xl text-zinc-100 hover:underline hover:underline-offset-4 md:text-3xl">
            {work.title}
          </WorkLink>
        </div>
        <span className="text-xs text-zinc-400">{work.disciplines.map((id) => disciplineShortName[id]).join(' · ')}</span>
      </motion.div>
    </section>
  );
}

export default function HomeView({ covers, openingImages }: { covers: WorkCovers; openingImages: string[] }) {
  return (
    <main className="bg-black text-zinc-100">
      {/* 开场：整屏背景图 + 自我介绍 */}
      {/* -mt-16：开场图铺到透明菜单栏下面，占满整屏 */}
      <section className="relative -mt-16 h-dvh overflow-hidden">
        <OpeningCarousel images={openingImages} />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent" />
        <motion.div
          className="relative flex h-full flex-col justify-end px-6 pb-16 md:px-10 md:pb-20"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="mx-auto w-full max-w-6xl">
            <h1 className="mb-6 font-mono text-4xl font-bold tracking-tight text-white md:text-6xl">SHIHAO DOMINIC DUAN</h1>
            <p className="mb-2 text-lg leading-relaxed text-zinc-300">Arts · Product · Design · Technology</p>
            <p className="text-zinc-400">LCF MA Fashion Futures 2025 & ZSTU BEng</p>
            {introCopy.length > 0 && (
              <div className="mt-6 max-w-2xl space-y-3 leading-7 text-zinc-300">
                {introCopy.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            )}
            <p className="mt-12 font-mono text-xs uppercase tracking-widest text-zinc-500">Scroll ↓</p>
          </div>
        </motion.div>
      </section>

      <WorksWithRoot covers={covers} />

      {/* 结尾：进入完整作品页 */}
      <section className="flex h-[50dvh] items-center justify-center">
        <Link href="/works" className="font-mono text-sm uppercase tracking-widest text-zinc-400 transition-colors hover:text-white">
          All works →
        </Link>
      </section>
    </main>
  );
}
