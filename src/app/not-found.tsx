import Link from 'next/link';
import { WorkHeader, WorkMain } from '@/components/work/WorkLayout';

export default function NotFound() {
  const link = 'text-zinc-500 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-100';
  return (
    <WorkMain>
      <div className="flex min-h-[60vh] flex-col justify-center">
        <WorkHeader eyebrow="■ 404 / not-found" title="NOT FOUND" subtitle="This page could not be found. / 页面不存在。" />
        <p className="flex gap-6 font-mono text-xs uppercase tracking-widest">
          <Link href="/home" className={link}>Home</Link>
          <Link href="/works" className={link}>All works</Link>
        </p>
      </div>
    </WorkMain>
  );
}
