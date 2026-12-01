import type { Metadata } from 'next';
import FilmPlayer from '@/components/FilmPlayer';
import { RhizomeScope } from '@/components/rhizome/Sprouted';
import { WorkFooter, WorkHeader, WorkMain } from '@/components/work/WorkLayout';

export const metadata: Metadata = { title: 'WaveSync | Shihao D. Duan' };

export default function WaveSyncPage() {
  return (
    <RhizomeScope href="/other-works/work-1">
    <WorkMain>
      <WorkHeader id="wavesync" />
      <FilmPlayer src="/videos/WaveSync.mp4" poster="/videos/WaveSync-poster.webp" title="Performance recording" meta="0:42 · 720p" />
      <WorkFooter id="wavesync" />
    </WorkMain>
    </RhizomeScope>
  );
}
