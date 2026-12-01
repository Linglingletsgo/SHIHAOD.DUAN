/**
 * 作品页和论文页上的正文。放在数据里而不是页面里，是为了让「文中发芽」（src/data/rhizome.ts）
 * 能扫描全站文字、找出不同页面之间的共同词。页面和索引都从这里读。
 */

/** GLITCH IN THE HIVE 的简介，每项一段 */
export const glitchSynopsis: readonly string[] = [
  'Imagine a world… beyond the body. Where flesh is no longer a boundary, and identity is no longer your own..',
  'We come from a time after the human form reached its peak and then… chose to abandon itself…',
  'A world where consciousness flows freely, but freedom comes at a cost..',
  'Where privacy is a myth, death is a decision, and to be human… is a question no one can answer anymore.',
  'A story of showing… and hiding. Of emotion… and rebellion. Of what remains… when the body disappears.',
  '“And what emerges… when it returns.”',
];

/** LCF CC SonySIE Project 的介绍，每项一段 */
export const sonyIntroduction: readonly string[] = [
  'In an era of growing Binary Polarization, individual consciousness is torn between absolute Order and Chaos.',
  'This creates an Existential Void, where individuals often seek a fleeting sensory escape through substances like tobacco and alcohol. This project aims to play a role like a cigarette.',
  'We are not looking for harmony or relaxation, but rather confronting this kind of reality in an absurdist way.',
];

/** 服装项目页的说明（墙没有说明） */
export const projectDescriptions: Readonly<Record<string, string>> = {
  "huan": "As desires increase, technology can bring healing, evolution, and sometimes loss of control. Buddhism promotes reducing desires for balance. Psychedelics can lead to both healing and loss of control. Buddhist meditation trains the brain and, like psychedelics, changes brain activity to offer new experiences. While meditation is a slow, long-term practice, psychedelics act quickly. This project proposes using wearable devices that apply the principles of both meditation and psychedelics to rapidly and controllably alter brain activity, enhancing self-control and happiness.",
  "ling": "The Yi are an ethnic minority in the southwestern part of China.They worship their ancestors,revere nature,and believe that all things have spirits.The project revolves around the Yi people’s ancestral worship activities,exploring the ways in which humans communicate with nature.",
  "gen": "In my hometown, individuals are often constrained by their native environment due to interpersonal relationships and possessions. Relationships among relatives, the importance of lineage continuity, and the excessive pursuit of land and property restrict personal growth and decision-making. These constraints stem from deep-seated notions of land belonging and clan loyalty. I aim to reveal how these societal constraints limit individual freedom and development, encouraging people to question and reconsider ingrained perspectives."
};

/** 本科论文摘要 */
export const thesisAbstract = {
  "en": "This undergraduate thesis applies input–output analysis to account for embodied carbon associated with China’s textile industry trade and examine its influencing factors. It brings together industry sustainability research, quantitative analysis, data processing and visualisation.",
  "zh": "本科毕业论文使用投入产出分析核算中国纺织产业贸易隐含碳并研究其影响因素，结合了产业可持续研究、定量分析、数据处理与可视化。"
} as const;
