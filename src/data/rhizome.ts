import { experienceById, skillEvidenceBySkillId, skills, toolById, tools } from '@/data/skills';
import type { BilingualText } from '@/data/skills/types';
import { works } from '@/data/works';
import { glitchSynopsis, projectDescriptions, sonyIntroduction, thesisAbstract } from '@/data/workTexts';

/*
 * 文中发芽（rhizome sprouts）：把全站文字里指向别处的词连起来。
 *
 * 1. TERMS：可以发芽的词——技能数据里的工具、作品名、一小组概念词。
 * 2. PASSAGES：全站可被连接的文字段落（作品简介、作品说明、论文摘要、技能定义 / 证据 / 工具）。
 *    每段有 href（所在页面）和 anchor（页面里的 id，点片段时跳过去并高亮）。
 * 3. 构建时扫描 PASSAGES，得到「词 → 出现位置」；至少出现在两处（或一处 + 词本身的作品页）才算有连接，才会被标出来。
 *
 * 页面里用 src/components/rhizome/Sprouted.tsx 渲染段落（自动把有连接的词包成 SproutMark），
 * 浮层和根须在 src/components/rhizome/RhizomeLayer.tsx。
 */

type Text = string | BilingualText;

export type TermKind = 'tool' | 'work' | 'concept';
type Term = Readonly<{
  id: string;
  label: string;
  kind: TermKind;
  aliases: readonly string[];
  /** 词本身的页面（作品页），会作为面板里的第一项 */
  home?: Readonly<{ href: string; label: string; external?: boolean }>;
}>;

export type PassageKind = 'work' | 'skill' | 'research';
type Passage = Readonly<{
  id: string;
  href: string;
  anchor: string;
  kind: PassageKind;
  /** 面板里显示的位置，例如作品名 / 技能名 */
  place: string;
  /** 中文界面（技能页切到中文）时的位置名 */
  placeZh?: string;
  text: Text;
}>;

// ───────────────────────────── 词表 ─────────────────────────────

/** 作品的别名：中文单字标题太容易误配，用英文副标题 */
const WORK_ALIASES: Readonly<Record<string, readonly string[]>> = {
  huan: ['Rapid Mind Evolution'],
  qiang: ['The Walls of China', 'Walls of China'],
  ling: ['Yi Ancestral'],
  gen: ['Shackles of the Native Land'],
  'sony-sie': ['SonySIE', 'Sony SIE'],
  'laura-korinth-archive': ['Laura Korinth'],
};

/** 概念词：不区分大小写，英文按词首匹配（archive 也能配到 archived / archives） */
const CONCEPTS: readonly Omit<Term, 'kind'>[] = [
  { id: 'rhizome', label: 'Rhizome / 根茎', aliases: ['rhizome', '根茎'] },
  { id: 'aigc', label: 'AIGC', aliases: ['AIGC'] },
  { id: 'knitwear', label: 'Knitwear / 针织', aliases: ['knitwear', 'knitting', '针织'] },
  { id: 'meditation', label: 'Meditation / 冥想', aliases: ['meditation', '冥想'] },
  { id: 'identity', label: 'Identity / 身份', aliases: ['identity', 'identities', '身份'] },
  { id: 'archive', label: 'Archive / 档案', aliases: ['archive', '档案'] },
  { id: 'embodied-carbon', label: 'Embodied carbon / 隐含碳', aliases: ['embodied carbon', 'embodied-carbon', '隐含碳'] },
  { id: 'sustainability', label: 'Sustainability / 可持续', aliases: ['sustainab', '可持续'] },
  { id: 'wearable', label: 'Wearable / 可穿戴', aliases: ['wearable', '可穿戴'] },
  { id: 'ancestral', label: 'Ancestral worship / 祭祖', aliases: ['ancestral', 'ancestor', '祖先', '祭祖'] },
  { id: '3d-printing', label: '3D printing / 3D 打印', aliases: ['3D printing', '3D打印', '3D 打印'] },
  { id: 'colour-grading', label: 'Colour grading / 调色', aliases: ['colour grading', 'color grading', '调色'] },
  // 作品之间的主题（2026-12 加入；中文单字太容易误配，不收）。音乐（专辑、歌词）按用户要求不进索引
  { id: 'freedom', label: 'Freedom / 自由', aliases: ['freedom', '自由'] },
  { id: 'desire', label: 'Desire / 欲望', aliases: ['desire', '欲望'] },
  { id: 'consciousness', label: 'Consciousness / 意识', aliases: ['consciousness', '意识'] },
  { id: 'escape', label: 'Escape / 逃离', aliases: ['escape', '逃离', '逃出'] },
  { id: 'hometown', label: 'Hometown / 故乡', aliases: ['hometown', '家乡', '故乡', '老家'] },
  { id: 'spirit', label: 'Spirit / 灵魂', aliases: ['spirit', '灵魂'] },
  { id: 'ego', label: 'Ego / 自我', aliases: ['ego', '自我'] },
  { id: 'nature', label: 'Nature / 自然', aliases: ['nature', '自然'] },
  { id: 'technology', label: 'Technology / 科技', aliases: ['technolog', '科技'] },
  // 2026-12-01 第二批：作品和技能之间反复出现的主题（太泛的词，如研究 / 视觉 / 数据，不收）
  { id: 'china', label: 'China / 中国', aliases: ['China', 'Chinese', '中国'] },
  { id: 'culture', label: 'Culture / 文化', aliases: ['cultur', '文化'] },
  { id: 'ethnic', label: 'Ethnic minority / 民族', aliases: ['ethnic', '民族', '彝族'] },
  { id: 'worship', label: 'Worship / 信仰', aliases: ['worship', '崇拜', '信仰'] },
  { id: 'textile', label: 'Textile / 纺织', aliases: ['textile', '纺织'] },
  { id: 'garment', label: 'Garment / 服装', aliases: ['garment', '服装'] },
  { id: 'photography', label: 'Photography / 摄影', aliases: ['photograph', '摄影'] },
  { id: '3d-modelling', label: '3D modelling & rendering / 建模与渲染', aliases: ['modelled', 'modelling', 'modeling', 'rendered', 'rendering', '建模', '渲染'] },
  { id: 'sound', label: 'Sound / 声音', aliases: ['sound', '声音'] },
  { id: 'interactive', label: 'Interaction / 交互', aliases: ['interactive', 'interaction', '交互', '互动'] },
  { id: 'real-time', label: 'Real-time / 实时', aliases: ['real-time', 'realtime', '实时'] },
  { id: 'performance', label: 'Performance / 表演', aliases: ['performance', 'performer', '表演', '演出'] },
  { id: 'sensor', label: 'Sensor / 传感器', aliases: ['sensor', '传感器'] },
  { id: 'brain', label: 'Brain / 大脑', aliases: ['brain', '大脑'] },
  { id: 'evolution', label: 'Evolution / 进化', aliases: ['evolution', 'evolv', '进化'] },
  { id: 'emotion', label: 'Emotion / 情绪', aliases: ['emotion', '情绪', '情感'] },
];

const isSingleCjk = (s: string) => /^[㐀-鿿]$/u.test(s);

const TERMS: readonly Term[] = [
  ...tools.map((tool) => ({
    id: `tool-${tool.id}`,
    label: tool.name,
    kind: 'tool' as const,
    aliases: [tool.name, ...(tool.label ? [tool.label.en, tool.label.zh] : [])].filter((a, i, all) => a.length > 1 && all.indexOf(a) === i),
  })),
  ...works.map((work) => ({
    id: `work-${work.id}`,
    label: work.title,
    kind: 'work' as const,
    aliases: [...(isSingleCjk(work.title) || work.id === 'music' ? [] : [work.title]), ...(WORK_ALIASES[work.id] ?? [])],
    home: { href: work.href, label: work.title, external: work.external },
  })),
  ...CONCEPTS.map((concept) => ({ ...concept, kind: 'concept' as const })),
].filter((term) => term.aliases.length > 0);

// ───────────────────────────── 段落登记表 ─────────────────────────────

const workTitle = (id: string) => works.find((work) => work.id === id)?.title ?? id;
const workHref = (id: string) => works.find((work) => work.id === id)?.href ?? '/works';

const PASSAGES: readonly Passage[] = [
  // 作品的一句话说明（作品详情页的副标题）
  ...works
    .filter((work) => !work.external && work.id !== 'music')
    .map((work) => ({ id: `summary-${work.id}`, href: work.href, anchor: 'summary', kind: 'work' as const, place: work.title, text: work.summary })),
  ...glitchSynopsis.map((text, i) => ({ id: `glitch-synopsis-${i}`, href: workHref('glitch-in-the-hive'), anchor: `synopsis-${i}`, kind: 'work' as const, place: workTitle('glitch-in-the-hive'), text })),
  ...sonyIntroduction.map((text, i) => ({ id: `sony-intro-${i}`, href: workHref('sony-sie'), anchor: `intro-${i}`, kind: 'work' as const, place: workTitle('sony-sie'), text })),
  ...Object.entries(projectDescriptions).map(([id, text]) => ({ id: `project-${id}`, href: workHref(id), anchor: 'description', kind: 'work' as const, place: workTitle(id), text })),
  { id: 'thesis-abstract', href: '/research/undergraduate-thesis', anchor: 'abstract', kind: 'research', place: 'Undergraduate thesis', text: thesisAbstract },
  // 技能：定义、证据句、用到的工具，都锚到同一条技能
  ...skills.flatMap((skill) => {
    const base = { href: '/skills', anchor: `skill-${skill.id}`, kind: 'skill' as const, place: skill.name.en, placeZh: skill.name.zh };
    const evidence = skillEvidenceBySkillId.get(skill.id);
    const toolNames = skill.toolIds.flatMap((id) => toolById.get(id)?.name ?? []);
    return [
      { ...base, id: `skill-${skill.id}`, text: skill.definition },
      ...(evidence && (!evidence.experienceId || experienceById.get(evidence.experienceId)) ? [{ ...base, id: `skill-${skill.id}-evidence`, text: evidence.description }] : []),
      ...(toolNames.length ? [{ ...base, id: `skill-${skill.id}-tools`, text: `Tools: ${toolNames.join(' · ')}` }] : []),
    ];
  }),
];

// ───────────────────────────── 匹配 ─────────────────────────────

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isLatin = (s: string) => /^[A-Za-z0-9]/.test(s);

/** 不区分大小写：每个字母展开成 [aA]（不用 (?i:…)——Vercel 构建用的 Node 不支持正则局部修饰符） */
const caseless = (body: string) => body.replace(/[A-Za-z]/g, (c) => `[${c.toLowerCase()}${c.toUpperCase()}]`);

/** 每个别名一个正则片段；工具 / 作品区分大小写、按整词；概念不区分大小写、按词首 */
function aliasPattern(term: Term, alias: string) {
  const body = escape(alias);
  if (!isLatin(alias)) return body;
  return term.kind === 'concept' ? `(?<![\\w])${caseless(body)}[\\w-]*` : `(?<![\\w.])${body}(?![\\w])`;
}

type Matcher = { regex: RegExp; termOfGroup: string[] };
function buildMatcher(terms: readonly Term[]): Matcher {
  // 长的别名优先（Geometry Nodes 先于 Nodes，DaVinci Resolve Project Server 先于 DaVinci Resolve）
  const entries = terms.flatMap((term) => term.aliases.map((alias) => ({ term, alias }))).sort((a, b) => b.alias.length - a.alias.length);
  return {
    regex: new RegExp(entries.map(({ term, alias }) => `(${aliasPattern(term, alias)})`).join('|'), 'gu'),
    termOfGroup: entries.map(({ term }) => term.id),
  };
}

type Match = { start: number; end: number; term: string };
function findMatches(text: string, matcher: Matcher): Match[] {
  const out: Match[] = [];
  for (const m of text.matchAll(matcher.regex)) {
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out.push({ start: m.index, end: m.index + m[0].length, term: matcher.termOfGroup[group] });
  }
  return out;
}

const locales = (text: Text): readonly (readonly [locale: 'en' | 'zh' | null, text: string])[] =>
  typeof text === 'string' ? [[null, text]] : [['en', text.en], ['zh', text.zh]];

// ───────────────────────────── 索引 ─────────────────────────────

type Excerpt = Readonly<{ before: string; match: string; after: string }>;
export type Occurrence = Readonly<{
  passage: string;
  href: string;
  anchor: string;
  kind: PassageKind;
  place: string;
  placeZh?: string;
  /** 中文片段（双语段落里中文也命中时才有） */
  zh?: Excerpt;
}> &
  Excerpt;
export type RhizomeTerm = Readonly<{ id: string; label: string; kind: TermKind; home?: Term['home'] }>;
export type RhizomeIndex = Readonly<{ terms: Readonly<Record<string, RhizomeTerm>>; occurrences: Readonly<Record<string, readonly Occurrence[]>> }>;

const WINDOW = 60;
function excerpt(raw: string, m: Match): Excerpt {
  const text = raw.replace(/\n+/g, ' / '); // 换行在片段里显示成 /（替换后长度会变，所以下面重新定位）
  const shift = raw.slice(0, m.start).replace(/\n+/g, ' / ').length - m.start;
  m = { ...m, start: m.start + shift, end: m.end + shift };
  let start = Math.max(0, m.start - WINDOW);
  let end = Math.min(text.length, m.end + WINDOW);
  // 尽量在空格处截断
  if (start > 0) start = text.indexOf(' ', start) > -1 && text.indexOf(' ', start) < m.start ? text.indexOf(' ', start) + 1 : start;
  if (end < text.length) end = text.lastIndexOf(' ', end) > m.end ? text.lastIndexOf(' ', end) : end;
  return { before: `${start > 0 ? '…' : ''}${text.slice(start, m.start)}`, match: text.slice(m.start, m.end), after: `${text.slice(m.end, end)}${end < text.length ? '…' : ''}` };
}

function buildIndex(): { index: RhizomeIndex; matcher: Matcher } {
  const all = buildMatcher(TERMS);
  const occurrences: Record<string, Occurrence[]> = {};
  for (const passage of PASSAGES) {
    const found = new Map<string, { first: Excerpt; zh?: Excerpt }>();
    for (const [locale, text] of locales(passage.text)) {
      const seenHere = new Set<string>();
      for (const m of findMatches(text, all)) {
        if (seenHere.has(m.term)) continue; // 同一段同一语言只记第一次
        seenHere.add(m.term);
        const ex = excerpt(text, m);
        const entry = found.get(m.term);
        if (!entry) found.set(m.term, locale === 'zh' ? { first: ex, zh: ex } : { first: ex });
        else if (locale === 'zh') entry.zh = ex;
      }
    }
    for (const [term, { first, zh }] of found) {
      (occurrences[term] ??= []).push({
        passage: passage.id,
        href: passage.href,
        anchor: passage.anchor,
        kind: passage.kind,
        place: passage.place,
        ...(passage.placeZh ? { placeZh: passage.placeZh } : {}),
        ...first,
        ...(zh && typeof passage.text !== 'string' ? { zh } : {}),
      });
    }
  }
  // 有连接 = 至少两个不同位置（页面 + 锚点），或者一个位置 + 词自己的作品页（且不在同一页）
  const linked = TERMS.filter((term) => {
    const places = new Set((occurrences[term.id] ?? []).map((o) => `${o.href}#${o.anchor}`));
    const homeElsewhere = term.home && !(occurrences[term.id] ?? []).every((o) => o.href === term.home?.href);
    return places.size >= 2 || (places.size === 1 && homeElsewhere);
  });
  const ids = new Set(linked.map((term) => term.id));
  return {
    index: {
      terms: Object.fromEntries(linked.map(({ id, label, kind, home }) => [id, { id, label, kind, ...(home ? { home } : {}) }])),
      occurrences: Object.fromEntries(Object.entries(occurrences).filter(([id]) => ids.has(id))),
    },
    matcher: buildMatcher(linked),
  };
}

const built = buildIndex();
export const rhizomeIndex = built.index;

// ───────────────────────────── 渲染用的切分 ─────────────────────────────

export type Segment = string | Readonly<{ term: string; text: string }>;

/** 把一段文字切成普通文字和可以发芽的词 */
export function segment(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of findMatches(text, built.matcher)) {
    if (m.start < last) continue;
    if (m.start > last) out.push(text.slice(last, m.start));
    out.push({ term: m.term, text: text.slice(m.start, m.end) });
    last = m.end;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** 某个工具在索引里有连接时，它的 term id */
export const toolTerm = (toolId: string) => (rhizomeIndex.terms[`tool-${toolId}`] ? `tool-${toolId}` : undefined);

/** 按 id 取登记过的段落文字（页面渲染时用，保证和索引里的是同一份） */
export const passageText = (id: string): Text | undefined => PASSAGES.find((passage) => passage.id === id)?.text;
