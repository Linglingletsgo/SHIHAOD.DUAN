import type { Metadata } from 'next';
import Image from 'next/image';
import ContactLinks from '@/components/ContactLinks';

export const metadata: Metadata = {
  title: 'About | Shihao D. Duan',
  description: 'Fashion designer, music producer and interdisciplinary artist. LCF MA Fashion Futures 2025 & ZSTU BEng.',
  alternates: { canonical: '/about' },
};

/**
 * 人像：从原图 ~/cover-sources/about/photo.JPG 调色导出（单色 + 暖色部分染成砖红）。
 * 调色脚本在 ~/cover-sources/about/grade.py：python3 grade.py photo.JPG portrait-mono-brick.jpg B 1600（再转成 .webp）
 */
// 换调色版本时用新文件名（图片压缩缓存按文件名记，同名替换会继续显示旧图）
const PORTRAIT = '/images/about/portrait-mono-brick.webp';

/** 和作品页悬停预览同一套「分析框」：细外框 + 四角加粗角标 + 四边中点刻度 + 上下读数 */
function PortraitFrame() {
  const corner = 'absolute h-4 w-4 border-brick';
  const tick = 'absolute bg-brick';
  return (
    <figure className="w-full max-w-md">
      <figcaption className="mb-2 flex justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-brick">
        <span>■ Fig. 01 / Portrait</span>
        <span>Shihao D. Duan</span>
      </figcaption>
      <div className="relative p-2">
        <span className="absolute inset-0 border border-brick/60" />
        <span className={`${corner} -left-px -top-px border-l-2 border-t-2`} />
        <span className={`${corner} -right-px -top-px border-r-2 border-t-2`} />
        <span className={`${corner} -bottom-px -left-px border-b-2 border-l-2`} />
        <span className={`${corner} -bottom-px -right-px border-b-2 border-r-2`} />
        <span className={`${tick} -top-2 left-1/2 h-2 w-px`} />
        <span className={`${tick} -bottom-2 left-1/2 h-2 w-px`} />
        <span className={`${tick} -left-2 top-1/2 h-px w-2`} />
        <span className={`${tick} -right-2 top-1/2 h-px w-2`} />
        <Image
          src={PORTRAIT}
          alt="Shihao D. Duan"
          width={1600}
          height={2400}
          priority
          sizes="(min-width: 1024px) 28rem, 90vw"
          className="block h-auto w-full"
        />
      </div>
      <p className="mt-2 flex justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-brick/80">
        <span>0.67:1 · Still</span>
        <span>Graded</span>
      </p>
    </figure>
  );
}

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-black px-6 pb-24 pt-12 text-zinc-100 md:px-10 md:pt-20">
      <div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <PortraitFrame />

        <div className="lg:pt-8">
          <h1 className="font-mono text-4xl font-bold tracking-tight md:text-6xl">SHIHAO DOMINIC DUAN</h1>
          <p className="mt-6 text-lg leading-relaxed text-zinc-300">Fashion Designer & Music Producer & Interdiscipline Artist</p>
          <p className="mt-2 text-zinc-400">LCF MA Fashion Futures 2025 & ZSTU BEng</p>

          <section className="mt-16" aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="mb-2 font-mono text-xs uppercase tracking-widest text-zinc-500">
              Contact
            </h2>
            <ContactLinks />
          </section>
        </div>
      </div>
    </main>
  );
}
