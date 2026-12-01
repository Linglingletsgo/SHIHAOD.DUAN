import type { Metadata } from 'next';
import Image from 'next/image';
import FilmPlayer from '@/components/FilmPlayer';
import { Credits, WorkFooter, WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';

export const metadata: Metadata = { title: 'GLITCH IN THE HIVE | Shihao D. Duan' };

const youtubeUrl = 'https://youtu.be/5CudZJwybjg';

const introduction = [
  'Imagine a world… beyond the body. Where flesh is no longer a boundary, and identity is no longer your own..',
  'We come from a time after the human form reached its peak and then… chose to abandon itself…',
  'A world where consciousness flows freely, but freedom comes at a cost..',
  'Where privacy is a myth, death is a decision, and to be human… is a question no one can answer anymore.',
  'A story of showing… and hiding. Of emotion… and rebellion. Of what remains… when the body disappears.',
  '“And what emerges… when it returns.”',
];

const credits = [
  ['DIRECTED BY', 'Shihao Duan'],
  ['WRITTEN BY', 'Shihao Duan & Larissa Lorenzi'],
  ['CAST', 'Anupreet & Shihao Duan'],
  ['DIRECTORS OF PHOTOGRAPHY', 'Qi Zhang & Shihao Duan'],
  ['COSTUME DESIGN', 'Qi Zhang, Anupreet & Larissa Lorenzi'],
  ['EDITED BY', 'Shihao Duan & Anupreet'],
  ['MUSIC & SOUND', 'Shihao Duan'],
  ['POST-PRODUCTION', 'Shihao Duan'],
];

const footageImages = [
  '01.webp',
  '02.webp',
  '03.webp',
  '04.webp',
  '05.webp',
  '06.webp',
  '07.webp',
  '08.webp',
  '09.webp',
  '10.webp',
  '11.webp',
  '12.webp',
];

export default function GlitchInTheHivePage() {
  return (
    <WorkMain>
      <WorkHeader id="glitch-in-the-hive" />

      {/* 完整影片：站内播放（R2），YouTube 留一个小链接 */}
      <FilmPlayer
        src="/videos/glitch-in-the-hive.mp4"
        poster="/videos/glitch-in-the-hive-poster.webp"
        title="Full film"
        meta="2:36 · 1080p"
        youtubeUrl={youtubeUrl}
      />

      <WorkSection label="Synopsis">
        <div className="max-w-3xl space-y-4 text-lg leading-relaxed text-zinc-300">
          {introduction.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </WorkSection>

      <WorkSection label="Footage">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {footageImages.map((imageName, index) => (
            <figure key={imageName}>
              <div className="relative aspect-video overflow-hidden border border-zinc-800 bg-zinc-900">
                <Image src={`/images/footage_GIH/${imageName}`} alt={`GLITCH IN THE HIVE footage ${index + 1}`} fill sizes="(min-width: 1024px) 496px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-1.5 text-right font-mono text-[10px] tracking-widest text-zinc-500">{String(index + 1).padStart(2, '0')} / {String(footageImages.length).padStart(2, '0')}</figcaption>
            </figure>
          ))}
        </div>
      </WorkSection>

      <WorkSection label="Credits">
        <Credits items={credits} />
      </WorkSection>

      <WorkFooter id="glitch-in-the-hive" />
    </WorkMain>
  );
}
