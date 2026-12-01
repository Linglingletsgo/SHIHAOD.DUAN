import type { Metadata } from 'next';
import { WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';
import { RhizomeScope, Sprouted } from '@/components/rhizome/Sprouted';
import { thesisAbstract } from '@/data/workTexts';
import ThesisPdfPreview from './ThesisPdfPreview';

export const metadata: Metadata = {
  title: 'Undergraduate Thesis | Shihao D. Duan',
  description: 'A research record on embodied carbon in China’s textile industry trade.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function UndergraduateThesisPage() {
  return (
    <RhizomeScope href="/research/undergraduate-thesis">
    <WorkMain>
      <WorkHeader
        eyebrow="■ Research record · BEng undergraduate thesis · 2025"
        title="Accounting for Embodied Carbon in China’s Textile Industry Trade and Its Influencing Factors: An Input–Output Approach"
        titleClassName="text-2xl leading-tight md:text-4xl"
        subtitle="基于投入产出法的中国纺织产业贸易隐含碳核算与影响因素研究"
      >
        <div id="abstract" data-passage className="space-y-4">
          <p>
            <Sprouted text={thesisAbstract.en} />
          </p>
          <p className="text-zinc-400">
            <Sprouted text={thesisAbstract.zh} />
          </p>
        </div>
      </WorkHeader>

      <WorkSection label="Full text · Chinese original and English translation / 中文原版与英文翻译版">
        <ThesisPdfPreview />
      </WorkSection>
    </WorkMain>
    </RhizomeScope>
  );
}
