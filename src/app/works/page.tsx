import type { Metadata } from 'next';
import { getWorkCovers } from '@/data/workCovers';
import WorksRhizome from './WorksRhizome';

export const metadata: Metadata = {
  title: 'Works | Shihao D. Duan',
  description: 'Interdisciplinary works across fashion, film, music, interaction and research, connected by the disciplines they share.',
  alternates: { canonical: '/works' },
};

export default function WorksPage() {
  // -mt-16：根茎铺到透明菜单栏下面，占满整页
  return (
    <main className="-mt-16 bg-black text-zinc-100">
      <WorksRhizome covers={getWorkCovers()} />
    </main>
  );
}
