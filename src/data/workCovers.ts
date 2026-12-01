import fs from 'node:fs';
import path from 'node:path';
import { mediaUrl } from '@/lib/media';
import manifest from './media-manifest.json';

/**
 * 作品封面：只在服务器端读取（页面的 server component 里调用，再作为 props 传给客户端组件）。
 *
 * 放法：把封面放进 public/images/covers/，文件名 = 作品 id（见 src/data/works.ts），例如
 *   public/images/covers/huan.mp4
 *   public/images/covers/qiang.jpg
 * 同一个作品放了多个格式时，按 EXT_PRIORITY 的顺序取：视频 > GIF > 静态图。
 * 视频旁边如果还有同名的静态图，它会作为视频加载出来之前的占位画面（poster）。
 *
 * 一个作品想放多段视频：在 id 后面加 _数字，按数字顺序依次播放、播完再从头循环，例如
 *   glitch-in-the-hive_1.mp4、glitch-in-the-hive_2.mp4（占位图仍然叫 glitch-in-the-hive.jpg）
 *
 * 没有封面的作品：作品页不显示悬停预览，首页只显示标题。
 *
 * 封面视频（mp4 / webm）不进 git，放好后运行 `npm run media:sync` 上传到 R2 并更新 media-manifest.json（要提交）。
 * 本地开发直接读文件夹；线上构建时文件夹里没有视频，就从 media-manifest.json 里找。静态图仍然留在 git 里、走 next/image。
 */
const COVER_DIR = path.join(process.cwd(), 'public', 'images', 'covers');
// .mov 在多数浏览器里放不了（尤其 Chrome / Firefox），请先转成 mp4
const VIDEO_EXT = ['mp4', 'webm'];
const STILL_EXT = ['webp', 'avif', 'png', 'jpg', 'jpeg'];
const EXT_PRIORITY = [...VIDEO_EXT, 'gif', ...STILL_EXT];

export type Cover = Readonly<{
  src: string;
  /** image：静态图，走 next/image 压缩；gif：原样显示；video：静音循环播放 */
  type: 'image' | 'gif' | 'video';
  /** 只有视频才有：同名静态图，作为占位画面 */
  poster?: string;
  /** 多段视频时按顺序排好的全部地址（第一段就是 src） */
  playlist?: readonly string[];
}>;

export type WorkCovers = Readonly<Record<string, Cover>>;

const MANIFEST_PREFIX = 'images/covers/';
const manifestCovers = new Map(
  Object.entries(manifest as Record<string, { v: string }>).flatMap(([key, value]) => (key.startsWith(MANIFEST_PREFIX) ? [[key.slice(MANIFEST_PREFIX.length), value.v] as const] : [])),
);

// 带上文件修改时间作为版本号：替换同名文件后地址会变，浏览器和 next/image 的缓存都不会再给旧图
// （本地没有这个文件时用清单里的版本号；视频地址指向 R2）
const url = (file: string) => {
  let version = manifestCovers.get(file) ?? '0';
  try {
    version = Math.floor(fs.statSync(path.join(COVER_DIR, file)).mtimeMs).toString(36);
  } catch {}
  const local = `/images/covers/${encodeURIComponent(file)}?v=${version}`;
  return VIDEO_EXT.includes(file.slice(file.lastIndexOf('.') + 1).toLowerCase()) ? mediaUrl(local) : local;
};

type Found = { file: string; ext: string; order: number };

export function getWorkCovers(): WorkCovers {
  let files: string[] = [];
  try {
    files = fs.readdirSync(COVER_DIR);
  } catch {}
  files = [...new Set([...files, ...manifestCovers.keys()])];
  // 按作品 id 收集文件；"id_2.mp4" 归到 id 下，顺序号 2（不带编号的算 0，排最前）
  const byId = new Map<string, Found[]>();
  for (const file of files) {
    if (file.startsWith('.')) continue; // .DS_Store、._xxx 等系统文件
    const dot = file.lastIndexOf('.');
    if (dot <= 0) continue;
    const ext = file.slice(dot + 1).toLowerCase();
    if (!EXT_PRIORITY.includes(ext)) continue;
    const base = file.slice(0, dot);
    const numbered = base.match(/^(.+)_(\d+)$/);
    const id = numbered ? numbered[1] : base;
    const order = numbered ? Number(numbered[2]) : 0;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id)!.push({ file, ext, order });
  }

  const covers: Record<string, Cover> = {};
  for (const [id, found] of byId) {
    const sorted = [...found].sort((a, b) => a.order - b.order);
    const videos = sorted.filter((f) => VIDEO_EXT.includes(f.ext));
    const pick = (exts: string[]) => exts.map((ext) => sorted.find((f) => f.ext === ext)).find(Boolean);
    const gif = pick(['gif']);
    const still = pick(STILL_EXT);
    if (videos.length > 0) {
      covers[id] = {
        src: url(videos[0].file),
        type: 'video',
        ...(still ? { poster: url(still.file) } : {}),
        ...(videos.length > 1 ? { playlist: videos.map((v) => url(v.file)) } : {}),
      };
    } else if (gif) covers[id] = { src: url(gif.file), type: 'gif' };
    else if (still) covers[id] = { src: url(still.file), type: 'image' };
  }
  return covers;
}
