'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Album } from '@/data/music';
import { mediaUrl } from '@/lib/media';

const pad = (n: number) => String(n).padStart(2, '0');
const formatTime = (time: number) => (Number.isFinite(time) ? `${Math.floor(time / 60)}:${pad(Math.floor(time % 60))}` : '0:00');
const label = 'font-mono text-[10px] uppercase tracking-[0.18em]';

/**
 * 专辑的曲目表 + 播放器 + 歌词。
 * 一次只有一个 <audio>：点一首歌就播放它（再点暂停），歌词跟着切换；播放中的曲目用砖红标出，进度条可拖动。
 *
 * 歌词：固定高度、在自己的框里滚动（桌面端吸附在屏幕上，手机端最多 60% 屏高），上下边缘渐隐。
 * 歌词没有时间轴，所以播放时按「播放进度 = 滚动进度」平滑跟随；用户自己滚动后暂停跟随 4 秒；FOLLOW 可关闭跟随。
 */
const USER_PAUSE_MS = 4000;
/** header：封面 + 专辑信息（服务器端渲染好传进来），放在左栏顶部；歌词占右栏，和封面顶部对齐 */
export default function AlbumPlayer({ album, header }: { album: Album; header: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [currentId, setCurrentId] = useState(album.songs[0]?.id);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const current = album.songs.find((song) => song.id === currentId) ?? album.songs[0];
  const lyricsBox = useRef<HTMLDivElement>(null);
  const userScrolledAt = useRef(0);
  const [follow, setFollow] = useState(true);

  // 换歌：歌词回到顶部
  useEffect(() => {
    lyricsBox.current?.scrollTo({ top: 0 });
  }, [currentId]);

  // 播放中按进度跟随滚动
  useEffect(() => {
    const box = lyricsBox.current;
    if (!box || !follow || !playing || duration <= 0) return;
    if (Date.now() - userScrolledAt.current < USER_PAUSE_MS) return;
    const max = box.scrollHeight - box.clientHeight;
    if (max <= 0) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ top: (time / duration) * max, behavior: reduce ? 'auto' : 'smooth' });
  }, [time, duration, playing, follow]);

  const markUserScroll = () => {
    userScrolledAt.current = Date.now();
  };

  useEffect(() => {
    const element = new Audio();
    element.preload = 'none';
    const onTime = () => setTime(element.currentTime);
    const onMeta = () => setDuration(element.duration);
    const onEnd = () => setPlaying(false);
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    element.addEventListener('timeupdate', onTime);
    element.addEventListener('loadedmetadata', onMeta);
    element.addEventListener('ended', onEnd);
    element.addEventListener('pause', onPause);
    element.addEventListener('play', onPlay);
    audio.current = element;
    return () => {
      element.pause();
      element.removeAttribute('src');
      element.load();
    };
  }, []);

  const toggle = (id: number) => {
    const element = audio.current;
    const song = album.songs.find((item) => item.id === id);
    if (!element || !song) return;
    if (id === currentId && element.src) {
      if (element.paused) void element.play();
      else element.pause();
      return;
    }
    setCurrentId(id);
    setTime(0);
    setDuration(0);
    element.src = mediaUrl(song.src);
    void element.play();
  };

  const seek = (value: number) => {
    if (audio.current && duration > 0) {
      audio.current.currentTime = value;
      setTime(value);
    }
  };

  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
      {header}
      <section className="mt-12">
        <h2 className={`mb-4 text-zinc-500 ${label}`}>Tracks</h2>
        <ol className="border-t border-zinc-800">
          {album.songs.map((song, index) => {
            const active = song.id === current?.id;
            const isPlaying = active && playing;
            return (
              <li key={song.id} className="border-b border-zinc-800">
                <button
                  type="button"
                  onClick={() => toggle(song.id)}
                  aria-pressed={isPlaying}
                  aria-label={`${isPlaying ? 'Pause' : 'Play'} ${song.title}`}
                  className="grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 py-4 text-left"
                >
                  <span className={`font-mono text-xs ${active ? 'text-brick' : 'text-zinc-500'}`}>{isPlaying ? '❚❚' : active && time > 0 ? '▶' : pad(index + 1)}</span>
                  <span className={`font-mono ${active ? 'text-zinc-100' : 'text-zinc-300'} hover:underline`}>{song.title}</span>
                  <span className="font-mono text-xs text-zinc-500">{song.duration}</span>
                </button>
                {active && (time > 0 || playing) && (
                  <div className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 pb-4">
                    <span />
                    <input
                      type="range"
                      min={0}
                      max={duration || 0}
                      step={0.1}
                      value={time}
                      onChange={(event) => seek(Number(event.target.value))}
                      aria-label="Seek"
                      className="h-1 w-full cursor-pointer accent-brick"
                    />
                    <span className="font-mono text-[10px] tracking-widest text-zinc-500">
                      {formatTime(time)} / {formatTime(duration)}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      </div>

      <section className="flex flex-col lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)] lg:self-start">
        <div className={`mb-4 flex items-baseline justify-between gap-4 ${label}`}>
          <h2 className="truncate text-zinc-500">Lyrics · {current?.title}</h2>
          <button
            type="button"
            aria-pressed={follow}
            onClick={() => setFollow((value) => !value)}
            title="Scroll lyrics with playback / 歌词跟随播放滚动"
            className="shrink-0 uppercase text-zinc-500 transition-colors hover:text-zinc-100 aria-pressed:text-brick"
          >
            {follow ? '●' : '○'} Follow
          </button>
        </div>
        <div className="relative min-h-0 flex-1 border-t border-zinc-800">
          <div
            ref={lyricsBox}
            onWheel={markUserScroll}
            onTouchStart={markUserScroll}
            onPointerDown={markUserScroll}
            onKeyDown={markUserScroll}
            tabIndex={0}
            aria-label={`Lyrics: ${current?.title ?? ''}`}
            className="max-h-[60vh] overflow-y-auto overscroll-contain px-2 py-10 leading-8 text-zinc-300 [mask-image:linear-gradient(to_bottom,transparent,black_2.5rem,black_calc(100%-2.5rem),transparent)] [scrollbar-width:thin] focus-visible:outline-none lg:h-full lg:max-h-none"
          >
            <div className="whitespace-pre-line text-center">{current?.lyrics || '—'}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
