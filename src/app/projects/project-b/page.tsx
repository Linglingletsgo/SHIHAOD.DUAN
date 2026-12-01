import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';

export const metadata: Metadata = { title: '墙 | Shihao D. Duan' };

export default function ProjectB() {
  return (
    <ProjectPage
      id="qiang"
      doc={{ dir: '/docs/qiang', pages: 11, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}