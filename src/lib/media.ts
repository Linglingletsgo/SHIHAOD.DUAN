/**
 * 大文件（音频、项目视频、PDF 逐页图片、封面视频）放在 Cloudflare R2，域名 media.dominicduan.com。
 * 本地开发时这些文件仍在 public/ 里（但不进 git），由开发服务器直接提供；
 * 生产构建时地址指向 R2。上传用 `npm run media:sync`（scripts/media-sync.mjs）。
 *
 * 想在本地生产构建里也用本地文件：NEXT_PUBLIC_MEDIA_BASE= npm run build（设为空字符串）。
 */
export const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE ?? (process.env.NODE_ENV === 'production' ? 'https://media.dominicduan.com' : '');

/** 站内路径（如 '/audio/a b.mp3'）→ 实际地址。已带查询串（?v=）的路径也可以传入 */
export function mediaUrl(path: string): string {
  if (!MEDIA_BASE) return path;
  const [pathname, query] = path.split('?');
  const encoded = pathname.split('/').map((segment) => encodeURIComponent(decodeURIComponent(segment))).join('/');
  return `${MEDIA_BASE}${encoded}${query ? `?${query}` : ''}`;
}
