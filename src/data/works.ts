import type { DisciplineId } from '@/data/skills/types';

/** 封面不写在这里：放进 public/images/covers/<id>.<扩展名>，见 src/data/workCovers.ts */
export type Work = Readonly<{
  id: string;
  title: string;
  /** 一句话说明，用于首页卡片和作品索引 */
  summary: string;
  href: string;
  external?: boolean;
  /** 作品与学科的真实关系；作品页的根茎连线完全由它生成 */
  disciplines: readonly DisciplineId[];
  /** 重要程度 1–3：作品页里标签、节点和封面预览的大小、布局优先级；3 级作品出现在首页 */
  importance: 1 | 2 | 3;
  /**
   * 作品页悬停预览的个性化截取（都可省略）：
   * - shape：'oval' 椭圆（默认，主体在中间的封面）/ 'wide' 圆角矩形（多张照片并排、人物贴边的封面，几乎保留整张图）
   * - zoom：放大倍数，≥ 1，默认 1；放大后只看到局部
   * - x / y：放大时以哪个点为中心，0–1（0 = 左/上，1 = 右/下），默认 0.5
   */
  preview?: Readonly<{ shape?: 'oval' | 'wide'; zoom?: number; x?: number; y?: number }>;
}>;

/** 作品页里学科节点的短名（完整名称见 src/data/skills/disciplines.json） */
export const disciplineShortName: Readonly<Partial<Record<DisciplineId, string>>> = {
  'fashion-textiles': 'Fashion & Textiles',
  'film-photography': 'Film & Photography',
  'music-sound': 'Music & Sound',
  'creative-technology': '3D & Interaction',
  'ai-web-software': 'AI & Web',
  'computing-infrastructure': 'Computing',
  'research-sustainability': 'Research & Critical Practice',
  'life-practical': 'Life & Practical',
};

export const works: readonly Work[] = [
  {
    id: 'glitch-in-the-hive',
    importance: 3,
    title: 'GLITCH IN THE HIVE',
    summary: 'Short film — direction, writing, cinematography, edit, sound.',
    href: '/other-works/glitch-in-the-hive',
    disciplines: ['film-photography', 'music-sound'],
  },
  {
    id: 'sony-sie',
    importance: 3,
    title: 'LCF CC SonySIE Project',
    summary: 'Real-time audiovisual performance system in TouchDesigner.',
    href: '/other-works/sony-sie',
    disciplines: ['creative-technology', 'music-sound'],
  },
  {
    id: 'obfuscation-archive',
    importance: 3,
    title: 'Obfuscation Identity Archive',
    summary: '3D web archive with AI-generated, automatically archived identities.',
    href: 'https://archive.dominicduan.com/',
    external: true,
    disciplines: ['ai-web-software', 'creative-technology', 'research-sustainability'],
  },
  {
    id: 'laura-korinth-archive',
    preview: { shape: 'wide' },
    importance: 3,
    title: 'Laura Korinth Archive',
    summary: 'Artist identity archive — a 3D web record of Berlin artist Laura Korinth, developed with her.',
    href: 'https://archive-laura.dominicduan.com/',
    external: true,
    disciplines: ['ai-web-software', 'creative-technology', 'research-sustainability'],
  },
  {
    id: 'huan',
    importance: 3,
    title: '幻',
    summary: 'Rapid Mind Evolution — wearable concept, fully modelled and rendered in 3D.',
    href: '/projects/project-a',
    disciplines: ['creative-technology', 'fashion-textiles'],
  },
  {
    id: 'qiang',
    preview: { shape: 'wide' },
    importance: 3,
    title: '墙',
    summary: 'The Walls of China — garments, 3D printing, TouchDesigner and Arduino.',
    href: '/projects/project-b',
    disciplines: ['fashion-textiles', 'creative-technology', 'film-photography'],
  },
  {
    id: 'ling',
    preview: { shape: 'wide' },
    importance: 2,
    title: '灵',
    summary: 'Yi Ancestral and Nature Worship — knitwear from cultural research.',
    href: '/projects/project-c',
    disciplines: ['fashion-textiles', 'research-sustainability'],
  },
  {
    id: 'gen',
    preview: { shape: 'wide' },
    importance: 3,
    title: '根',
    summary: 'Shackles of the Native Land — knitwear, cultural research, photography.',
    href: '/projects/project-d',
    disciplines: ['fashion-textiles', 'research-sustainability', 'film-photography'],
  },
  {
    id: 'digital-alchemy',
    importance: 1,
    title: 'Digital Alchemy',
    summary: 'Speculative AIGC film and web, graded and finished in post.',
    href: 'https://digitalalchemy.dominicduan.com',
    external: true,
    disciplines: ['film-photography', 'ai-web-software', 'research-sustainability'],
  },
  {
    id: 'wavesync',
    importance: 1,
    title: 'WaveSync',
    summary: 'Sound-driven interactive visuals.',
    href: '/other-works/work-1',
    disciplines: ['music-sound', 'creative-technology'],
  },
  {
    id: 'music',
    importance: 1,
    title: '张嗣泳',
    summary: 'Albums and singles — lyrics, composition, production, mixing.',
    href: '/music',
    disciplines: ['music-sound'],
  },
  {
    id: 'rightclick',
    importance: 1,
    title: 'RightClick',
    summary: 'macOS Finder context-menu utility.',
    href: 'https://github.com/Linglingletsgo/RightClick',
    external: true,
    disciplines: ['ai-web-software', 'computing-infrastructure'],
  },
];
