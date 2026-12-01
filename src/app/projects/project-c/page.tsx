import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';
import { projectDescriptions } from '@/data/workTexts';

export const metadata: Metadata = { title: '灵 | Shihao D. Duan' };

export default function ProjectC() {
  return (
    <ProjectPage
      id="ling"
      description={projectDescriptions['ling']}
      doc={{ dir: '/docs/ling', pages: 7, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}