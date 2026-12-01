import type { Metadata } from 'next';
import FilmPlayer from '@/components/FilmPlayer';
import { WorkFooter, WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';

export const metadata: Metadata = { title: 'LCF CC SonySIE Project | Shihao D. Duan' };

const youtubeUrl = 'https://youtu.be/mkeYKIexlx8';
const introduction = [
  'In an era of growing Binary Polarization, individual consciousness is torn between absolute Order and Chaos.',
  'This creates an Existential Void, where individuals often seek a fleeting sensory escape through substances like tobacco and alcohol. This project aims to play a role like a cigarette.',
  'We are not looking for harmony or relaxation, but rather confronting this kind of reality in an absurdist way.',
];

export default function SonySIEPage() {
  return (
    <WorkMain>
      <WorkHeader id="sony-sie">
        {introduction.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </WorkHeader>

      {/* 两段影片：站内播放（R2）；YouTube 上的是 Visual showcase */}
      <WorkSection label="Films">
        <div className="space-y-12">
          <FilmPlayer src="/videos/sony-sie-demo.mp4" poster="/videos/sony-sie-demo-poster.webp" title="Demo" meta="1:20 · 1080p60" />
          <FilmPlayer src="/videos/sony-sie-showcase.mp4" poster="/videos/sony-sie-showcase-poster.webp" title="Visual showcase" meta="1:54 · 1080p60" youtubeUrl={youtubeUrl} />
        </div>
      </WorkSection>

      <WorkFooter id="sony-sie" />
    </WorkMain>
  );
}
