import type { Metadata } from 'next';
import { WorkHeader, WorkMain, WorkSection } from '@/components/work/WorkLayout';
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
    <WorkMain>
      <WorkHeader
        eyebrow="■ Research record · BEng undergraduate thesis · 2025"
        title="Accounting for Embodied Carbon in China’s Textile Industry Trade and Its Influencing Factors: An Input–Output Approach"
        titleClassName="text-2xl leading-tight md:text-4xl"
        subtitle="基于投入产出法的中国纺织产业贸易隐含碳核算与影响因素研究"
      >
        <p>
          This undergraduate thesis applies input–output analysis to account for embodied carbon associated with China&apos;s textile industry trade and examine its influencing factors. It brings together industry sustainability research, quantitative analysis, data processing and visualisation.
        </p>
        <p className="text-zinc-400">
          本科毕业论文使用投入产出分析核算中国纺织产业贸易隐含碳并研究其影响因素，结合了产业可持续研究、定量分析、数据处理与可视化。
        </p>
      </WorkHeader>

      <WorkSection label="Full text · Chinese original and English translation / 中文原版与英文翻译版">
        <ThesisPdfPreview />
      </WorkSection>
    </WorkMain>
  );
}
