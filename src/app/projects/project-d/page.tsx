import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';
import { projectDescriptions } from '@/data/workTexts';

export const metadata: Metadata = { title: '根 | Shihao D. Duan' };

export default function ProjectD() {
  return (
    <ProjectPage
      id="gen"
      description={projectDescriptions['gen']}
      doc={{ dir: '/docs/gen', pages: 5, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}
    