/**
 * 把 PDF 拆成的逐页图片竖向排列，代替 <object> 嵌入 PDF（浏览器 PDF 插件糊、卡，手机上常常打不开）。
 * 图片由 scripts/pdf-to-pages.py 生成，放在 public/docs/<name>/（不进 git，`npm run media:sync` 传到 R2）：
 *   01-<大宽度>.webp、01-<小宽度>.webp …（两档宽度，浏览器按屏幕挑一档；不走 next/image，不占图片优化额度）
 * 前两页立即加载，其余接近视口时才加载。
 */
import { mediaUrl } from '@/lib/media';

export type DocSource = Readonly<{
  /** public 下的目录，例如 '/docs/huan' */
  dir: string;
  pages: number;
  /** 两档图片宽度（像素） */
  widths: readonly [small: number, large: number];
  /** 页面宽高比，用来提前占位，避免加载时跳动 */
  aspect: readonly [width: number, height: number];
}>;

const pad = (n: number) => String(n).padStart(2, '0');

export default function DocPages({ doc, sizes, label, className = '' }: { doc: DocSource; sizes: string; label: string; className?: string }) {
  const [small, large] = doc.widths;
  const [aw, ah] = doc.aspect;
  return (
    <div className={`space-y-6 ${className}`}>
      {Array.from({ length: doc.pages }, (_, i) => {
        const n = pad(i + 1);
        const src = (w: number) => mediaUrl(`${doc.dir}/${n}-${w}.webp`);
        return (
          <figure key={n}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 已经预先压缩成两档 WebP，直接用 srcset */}
            <img
              src={src(small)}
              srcSet={`${src(small)} ${small}w, ${src(large)} ${large}w`}
              sizes={sizes}
              width={aw}
              height={ah}
              loading={i < 2 ? 'eager' : 'lazy'}
              decoding="async"
              alt={`${label} — ${i + 1} / ${doc.pages}`}
              className="block h-auto w-full border border-zinc-800 bg-zinc-900"
              draggable={false}
            />
            <figcaption className="mt-2 text-right font-mono text-[10px] tracking-widest text-zinc-500" aria-hidden="true">
              {n} / {pad(doc.pages)}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
