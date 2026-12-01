import { mediaUrl } from '@/lib/media';

/**
 * 站内影片播放器：等宽读数 + 细边框 + 原生播放控件。
 * 影片放在 R2（public/videos/ 下，`npm run media:sync` 上传）；网页版的转码参数见 docs/HANDOFF.md。
 */
export default function FilmPlayer({
  src,
  poster,
  title,
  meta,
  youtubeUrl,
}: {
  /** 站内路径，例如 '/videos/glitch-in-the-hive.mp4' */
  src: string;
  poster: string;
  title: string;
  /** 读数行右侧，例如 '2:36 · 1080p' */
  meta?: string;
  /** 可选：同一部片子在 YouTube 上的地址，显示成一个小链接 */
  youtubeUrl?: string;
}) {
  return (
    <figure>
      <figcaption className="mb-2 flex justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
        <span className="truncate">■ {title}</span>
        {meta && <span className="shrink-0">{meta}</span>}
      </figcaption>
      <video
        controls
        controlsList="nodownload"
        playsInline
        preload="metadata"
        poster={mediaUrl(poster)}
        className="block aspect-video w-full border border-zinc-800 bg-[#000]"
      >
        <source src={mediaUrl(src)} type="video/mp4" />
      </video>
      {youtubeUrl && (
        <p className="mt-2 text-right font-mono text-[10px] uppercase tracking-[0.18em]">
          <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-500 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-100">
            Also on YouTube ↗
          </a>
        </p>
      )}
    </figure>
  );
}
