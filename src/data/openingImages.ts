import fs from 'node:fs';
import path from 'node:path';

/**
 * 首页开场轮播图：只在服务器端读取。
 * 把图片放进 public/images/opening/ 即可，文件名随意（每次打开随机顺序播放）。
 * 支持 jpg / jpeg / png / webp / avif；建议横图、宽 2000px 以上。
 */
const OPENING_DIR = path.join(process.cwd(), 'public', 'images', 'opening');
const EXT = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

export function getOpeningImages(): string[] {
  let files: string[] = [];
  try {
    files = fs.readdirSync(OPENING_DIR);
  } catch {
    return [];
  }
  return files
    .filter((file) => !file.startsWith('.') && EXT.includes(file.slice(file.lastIndexOf('.') + 1).toLowerCase()))
    .sort()
    .map((file) => {
      // 修改时间做版本号：替换同名文件后不会拿到缓存的旧图
      const version = Math.floor(fs.statSync(path.join(OPENING_DIR, file)).mtimeMs).toString(36);
      return `/images/opening/${encodeURIComponent(file)}?v=${version}`;
    });
}
