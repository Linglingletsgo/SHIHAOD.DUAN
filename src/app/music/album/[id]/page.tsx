import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { WorkMain } from '@/components/work/WorkLayout';
import { albums, albumsById } from '@/data/music';
import AlbumPlayer from './AlbumPlayer';

const label = 'font-mono text-[10px] uppercase tracking-[0.18em]';
const pad = (n: number) => String(n).padStart(2, '0');

export function generateStaticParams() {
  return albums.map((album) => ({ id: String(album.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const album = albumsById[Number((await params).id)];
  return { title: album ? `${album.title} · 张嗣泳 | Shihao D. Duan` : 'Album | Shihao D. Duan' };
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const album = albumsById[Number((await params).id)];
  if (!album) notFound();
  const index = albums.findIndex((item) => item.id === album.id);

  return (
    <WorkMain width="max-w-6xl">
      <nav className={`mb-10 ${label}`}>
        <Link href="/music" className="text-zinc-500 transition-colors hover:text-zinc-100">
          ← 张嗣泳 · Discography
        </Link>
      </nav>

      <AlbumPlayer
        album={album}
        header={
          <header key="album-header">
            <div className="relative aspect-square w-full overflow-hidden border border-zinc-800 bg-zinc-900">
              <Image src={album.cover} alt={album.title} fill priority sizes="(min-width: 1024px) 544px, 100vw" className="object-cover" />
            </div>
            <p className={`mb-4 mt-8 text-zinc-500 ${label}`}>
              ■ {pad(index + 1)} / {pad(albums.length)} · {album.date} · {album.songs.length} {album.songs.length === 1 ? 'track' : 'tracks'}
            </p>
            <h1 className="font-mono text-4xl font-bold tracking-tight md:text-5xl">{album.title}</h1>
            <p className="mt-4 text-lg text-zinc-400">{album.artist}</p>
            {album.description && <p className="mt-6 max-w-xl leading-relaxed text-zinc-300">{album.description}</p>}
          </header>
        }
      />
    </WorkMain>
  );
}
