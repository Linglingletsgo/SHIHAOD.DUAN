'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Cover } from '@/data/workCovers';

type Props = {
  cover: Cover;
  alt: string;
  /** 铺满父元素（父元素需要 relative） */
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
  quality?: number;
  priority?: boolean;
  /** 只要一个静态画面（例如模糊背景）：视频有占位图时用占位图，省掉一路视频解码 */
  still?: boolean;
  onLoad?: () => void;
};

/** 作品封面：静态图、GIF 或视频，统一用这一个组件显示 */
export default function CoverMedia({ cover, alt, fill, className = '', style, sizes, quality, priority, still, onLoad }: Props) {
  if (cover.type === 'video' && !(still && cover.poster)) {
    return <CoverVideo cover={cover} alt={alt} fill={fill} className={className} style={style} onLoad={onLoad} />;
  }
  const src = cover.type === 'video' ? cover.poster! : cover.src;
  const size = fill ? { fill: true } : { width: 1200, height: 750 };
  return (
    <Image
      src={src}
      alt={alt}
      {...size}
      sizes={sizes}
      quality={quality}
      priority={priority}
      // GIF 不能经过压缩，否则会变成静止的第一帧
      unoptimized={cover.type === 'gif'}
      className={className}
      style={style}
      onLoad={onLoad}
    />
  );
}

/**
 * 静音循环的视频：只在进入视口时播放，离开就暂停，避免一页同时解码好几路视频。
 * 多段视频（playlist）时叠放在一起：当前这段播完就切到下一段，最后一段播完回到第一段。
 * 下一段提前预加载，切换时直接显示，不会闪黑。
 * 懒加载：离视口还有半屏以上时不给视频地址（只显示占位图），一页好几个视频不会一打开就全部下载。
 */
function CoverVideo({ cover, alt, fill, className, style, onLoad }: Omit<Props, 'sizes' | 'quality' | 'priority' | 'still'>) {
  const sources = cover.playlist ?? [cover.src];
  const multi = sources.length > 1;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const inView = useRef(false);
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);

  // 接近视口（上下半屏以内）才开始加载；加载过就保持
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || near) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: '50% 0px' },
    );
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [near]);

  // 刚拿到视频地址时，如果已经在视口里就直接开始播放
  useEffect(() => {
    if (near && inView.current) videoRefs.current[active]?.play().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在 near 变化时补一次播放
  }, [near]);

  // 进出视口：播放 / 暂停当前这段
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        const video = videoRefs.current[active];
        if (!video) return;
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.1 },
    );
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [active]);

  // 切换到新的一段：从头播放它，其余的暂停并倒回开头
  useEffect(() => {
    if (!multi) return;
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === active) {
        video.currentTime = 0;
        if (inView.current) video.play().catch(() => {});
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [active, multi]);

  const next = (active + 1) % sources.length;
  return (
    <div ref={wrapperRef} className={fill ? 'absolute inset-0' : 'relative'}>
      {sources.map((src, i) => (
        <video
          key={src}
          ref={(el) => {
            videoRefs.current[i] = el;
          }}
          src={near ? src : undefined}
          // 占位图只配给第一段，其余段在被切到之前已经预加载好了
          poster={i === 0 ? cover.poster : undefined}
          aria-label={i === 0 && alt ? alt : undefined}
          aria-hidden={i === 0 && alt ? undefined : true}
          muted
          loop={!multi}
          playsInline
          preload={!near ? 'none' : i === active || i === next ? 'auto' : 'metadata'}
          // 第一段（非铺满时）留在文档流里撑开尺寸，其余叠在它上面
          className={`${fill || i > 0 ? 'absolute inset-0 h-full w-full' : ''} ${className} transition-opacity duration-150 ${i === active ? 'opacity-100' : 'opacity-0'}`}
          style={style}
          onLoadedData={i === 0 ? onLoad : undefined}
          onEnded={multi ? () => setActive(next) : undefined}
        />
      ))}
    </div>
  );
}
