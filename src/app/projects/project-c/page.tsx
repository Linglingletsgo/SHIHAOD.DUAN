import type { Metadata } from 'next';
import ProjectPage from '@/components/ProjectPage';

export const metadata: Metadata = { title: '灵 | Shihao D. Duan' };

export default function ProjectC() {
  return (
    <ProjectPage
      id="ling"
      description="The Yi are an ethnic minority in the southwestern part of China.They worship their ancestors,revere nature,and believe that all things have spirits.The project revolves around the Yi people’s ancestral worship activities,exploring the ways in which humans communicate with nature."
      doc={{ dir: '/docs/ling', pages: 7, widths: [1200, 2400], aspect: [2400, 1200] }}
    />
  );
}