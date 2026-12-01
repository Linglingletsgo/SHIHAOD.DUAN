import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';
import { projectDescriptions } from '@/data/workTexts';

export const metadata: Metadata = { title: '幻 | Shihao D. Duan' };

export default function ProjectA() {
  return (
    <ProjectPage
      id="huan"
      description={projectDescriptions['huan']}
      videoUrl="/videos/huan.mp4"
      videoPoster="/videos/huan-poster.webp"
      videoMeta="0:19 · 1080p"
      doc={{ dir: '/docs/huan', pages: 7, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}