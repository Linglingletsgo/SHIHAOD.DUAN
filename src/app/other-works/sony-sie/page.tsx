import type { Metadata } from 'next';
import FilmPlayer from '@/components/FilmPlayer';
import { RhizomeScope, Sprouted } from '@/components/rhizome/Sprouted';
import { WorkFooter, WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';
import { sonyIntroduction as introduction } from '@/data/workTexts';

export const metadata: Metadata = { title: 'LCF CC SonySIE Project | Shihao D. Duan' };

const youtubeUrl = 'https://youtu.be/mkeYKIexlx8';
export default function SonySIEPage() {
  return (
    <RhizomeScope href="/other-works/sony-sie">
    <WorkMain>
      <WorkHeader id="sony-sie">
        {introduction.map((paragraph, i) => (
          <p key={paragraph} id={`intro-${i}`} data-passage>
            <Sprouted text={paragraph} />
          </p>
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
    </RhizomeScope>
  );
}
