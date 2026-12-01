import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';

export const metadata: Metadata = { title: '根 | Shihao D. Duan' };

export default function ProjectD() {
  return (
    <ProjectPage
      id="gen"
      description="In my hometown, individuals are often constrained by their native environment due to interpersonal relationships and possessions. Relationships among relatives, the importance of lineage continuity, and the excessive pursuit of land and property restrict personal growth and decision-making. These constraints stem from deep-seated notions of land belonging and clan loyalty. I aim to reveal how these societal constraints limit individual freedom and development, encouraging people to question and reconsider ingrained perspectives."
      doc={{ dir: '/docs/gen', pages: 5, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}
    