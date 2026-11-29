'use client';

import { getImageProps } from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import TextType from "@/components/TextType";
import LiquidEther from "@/components/LiquidEther";

const liquidEtherColors = ['#000000', '#1A1A1A', '#4A4A4A', '#8A8A8A', '#000000'];
const textTypeVariableSpeed = { min: 80, max: 120 };
const handleSentenceComplete = () => {};

export type HomePreload = {
  openingImages: string[];
  firstCoverStill?: string;
  firstCoverVideo?: string;
};

type Task = { label: string; weight: number; run: () => Promise<unknown> };

/** 预加载最多等这么久，超时就直接进入首页（网络慢时不会卡住） */
const PRELOAD_TIMEOUT = 8000;
/** 进度条至少显示这么久，避免一闪而过 */
const MIN_DURATION = 600;

/** 按 next/image 在首页会用的同样参数生成地址并加载，浏览器缓存里就是首页要的那一张 */
function loadImage(src: string, sizes: string, quality?: number) {
  const { props } = getImageProps({ src, alt: '', fill: true, sizes, quality });
  return new Promise<void>((resolve) => {
    const img = new window.Image();
    img.onload = img.onerror = () => resolve();
    img.sizes = sizes;
    if (props.srcSet) img.srcset = props.srcSet;
    img.src = props.src;
  });
}

/** 视频：缓冲到可以流畅播放为止 */
function loadVideo(src: string) {
  return new Promise<void>((resolve) => {
    const video = document.createElement('video');
    const done = () => resolve();
    video.muted = true;
    video.preload = 'auto';
    video.addEventListener('canplaythrough', done, { once: true });
    video.addEventListener('error', done, { once: true });
    video.src = src;
    video.load();
  });
}

export default function Landing({ preload }: { preload: HomePreload }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState('');
  const started = useRef(false);

  useEffect(() => {
    router.prefetch('/home');
  }, [router]);

  const handleClick = () => {
    if (started.current) return;
    started.current = true;
    setLoading(true);

    const tasks: Task[] = [
      // 首页右侧的 3D 进度条（three.js，体积最大的一块代码）
      { label: '3D network', weight: 2, run: () => import('./home/NetworkProgress') },
      ...preload.openingImages.map((src) => ({ label: 'Opening image', weight: 2, run: () => loadImage(src, '100vw') })),
      ...(preload.firstCoverStill
        ? [
            { label: 'First work', weight: 1, run: () => loadImage(preload.firstCoverStill!, '25vw', 50) },
            { label: 'First work', weight: 1, run: () => loadImage(preload.firstCoverStill!, '(min-width: 1024px) 80vw, 85vw', 90) },
          ]
        : []),
      ...(preload.firstCoverVideo ? [{ label: 'First work video', weight: 3, run: () => loadVideo(preload.firstCoverVideo!) }] : []),
    ];
    const total = tasks.reduce((sum, task) => sum + task.weight, 0);
    let done = 0;
    const remaining = new Set(tasks);
    setCurrent(tasks[0]?.label ?? '');

    const all = Promise.all(
      tasks.map((task) =>
        task
          .run()
          .catch(() => {})
          .then(() => {
            done += task.weight;
            remaining.delete(task);
            setProgress(done / total);
            // 读数显示还没加载完的那一项
            const next = remaining.values().next().value;
            if (next) setCurrent(next.label);
          }),
      ),
    );
    const timeout = new Promise((resolve) => setTimeout(resolve, PRELOAD_TIMEOUT));
    const minimum = new Promise((resolve) => setTimeout(resolve, MIN_DURATION));
    Promise.all([Promise.race([all, timeout]), minimum]).then(() => {
      setProgress(1);
      // 让进度条走满再跳转
      setTimeout(() => router.push('/home'), 250);
    });
  };

  return (
    <div 
      className="min-h-dvh w-full bg-black cursor-pointer relative overflow-hidden"
      onClick={handleClick}
    >
      {/* LiquidEther 背景效果 */}
      <div className="absolute inset-0 w-full h-full">
        <LiquidEther 
          mouseForce={2}
          cursorSize={40}
          colors={liquidEtherColors}
          autoDemo={true}
          autoSpeed={0.05}
          autoIntensity={0.3}
          isViscous={false}
          viscous={2}
          resolution={0.1}
          dt={0.002}
          iterationsViscous={2}
          iterationsPoisson={2}
          BFECC={false}
        />
      </div>
      
      {/* 预加载进度：点击后出现，加载完进入首页 */}
      <div
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-6 bottom-16 z-20 mx-auto max-w-xl transition-opacity duration-300 md:bottom-24 ${loading ? 'opacity-100' : 'opacity-0'}`}
      >
        <div className="mb-2 flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-brick">
          <span>{!loading ? '' : progress >= 1 ? 'Ready' : `Loading · ${current}`}</span>
          <span>{String(Math.round(progress * 100)).padStart(3, '0')}%</span>
        </div>
        <div className="h-px w-full bg-zinc-700">
          <div className="h-px bg-brick transition-[width] duration-300 ease-out" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      {/* TextType 名字 */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <TextType
          text="SHIHAO D. DUAN"
          as="h1"
          className="text-6xl md:text-8xl font-bold text-zinc-100 tracking-tight text-center"
          typingSpeed={100}
          initialDelay={500}
          pauseDuration={3000}
          deletingSpeed={50}
          loop={true}
          showCursor={true}
          cursorCharacter="|"
          cursorBlinkDuration={0.8}
          variableSpeed={textTypeVariableSpeed}
          onSentenceComplete={handleSentenceComplete}
        />
      </div>
    </div>
  );
}
