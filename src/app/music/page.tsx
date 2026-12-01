import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { WorkFooter, WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';
import { albums } from '@/data/music';

export const metadata: Metadata = { title: '张嗣泳 · Music | Shihao D. Duan' };

const pad = (n: number) => String(n).padStart(2, '0');

export default function MusicPage() {
  const tracks = albums.reduce((sum, album) => sum + album.songs.length, 0);
  return (
    <WorkMain width="max-w-6xl">
      <WorkHeader id="music" />

      <WorkSection label={`Discography · ${albums.length} releases · ${tracks} tracks`}>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {albums.map((album, index) => (
            <li key={album.id}>
              <Link href={`/music/album/${album.id}`} className="group block">
                <div className="relative aspect-square overflow-hidden border border-zinc-800 bg-zinc-900">
                  <Image src={album.cover} alt={album.title} fill sizes="(min-width: 1024px) 270px, (min-width: 640px) 30vw, 45vw" className="object-cover" />
                </div>
                <p className="mt-3 flex justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  <span>{pad(index + 1)}</span>
                  <span>{album.date}</span>
                </p>
                <h2 className="mt-1 font-mono text-base leading-snug text-zinc-100 group-hover:underline">{album.title}</h2>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  {album.songs.length} {album.songs.length === 1 ? 'track' : 'tracks'}
                </p>
              </Link>
            </li>
          ))}
        </ol>
      </WorkSection>

      <WorkFooter id="music" />
    </WorkMain>
  );
}
