import Link from 'next/link';
import { disciplineIdsBySkillId, disciplines, domains, experienceById, knowledgeById, skillEvidenceBySkillId, skills, skillsUpdatedAt, toolById } from '@/data/skills';
import type { BilingualText, Experience, SkillEvidence, SkillTool } from '@/data/skills/types';
import { SproutMark } from '@/components/rhizome/RhizomeLayer';
import { SproutedLocalized } from '@/components/rhizome/Sprouted';
import { toolTerm } from '@/data/rhizome';
import DisciplineFilter, { DisciplineTags } from './DisciplineFilter';

function LocalizedText({ text }: { text: BilingualText }) {
  return <><span data-content-locale="zh">{text.zh}</span><span data-content-locale="en">{text.en}</span></>;
}

/** 证据里指向作品 / 经历的链接：灰色下划线，悬停变砖红（它连着作品，是「活的」关系） */
function EvidenceAnchor({ experience, children, locale }: { experience: Experience; children: string; locale: 'zh' | 'en' }) {
  const className = 'underline decoration-zinc-600 underline-offset-4 transition-colors hover:text-brick hover:decoration-brick';
  if (experience.href?.startsWith('/')) return <Link href={experience.href} className={className}>{children}</Link>;
  return <a href={experience.href} target="_blank" rel="noreferrer" className={className}>{children}<span className="sr-only">{locale === 'zh' ? '（在新标签页打开）' : ' (opens in a new tab)'}</span></a>;
}

function EvidenceSentence({ evidence, experience }: { evidence: SkillEvidence; experience?: Experience }) {
  return <>{(['zh', 'en'] as const).map((locale) => {
    const text = evidence.description[locale];
    const linkText = evidence.linkText?.[locale];
    if (!experience?.href || !linkText) return <span key={locale} data-content-locale={locale}>{text}</span>;
    const linkStart = text.indexOf(linkText);
    return <span key={locale} data-content-locale={locale}>{text.slice(0, linkStart)}<EvidenceAnchor experience={experience} locale={locale}>{linkText}</EvidenceAnchor>{text.slice(linkStart + linkText.length)}</span>;
  })}</>;
}

/** 最后更新日期：中文「2026 年 8 月 31 日」，英文「31 August 2026」 */
function UpdatedAt({ date }: { date: string }) {
  const [year, month, day] = date.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return (
    <time dateTime={date}>
      <span data-content-locale="zh">最后更新 {year} 年 {month} 月 {day} 日</span>
      <span data-content-locale="en">Last updated {day} {months[month - 1]} {year}</span>
    </time>
  );
}

function ToolName({ tool }: { tool: SkillTool }) {
  const name = tool.label ? <LocalizedText text={tool.label} /> : tool.name;
  const term = toolTerm(tool.id);
  return term ? <SproutMark term={term}>{name}</SproutMark> : name;
}

const pad = (n: number) => String(n).padStart(2, '0');
const label = 'font-mono text-[10px] uppercase tracking-widest text-zinc-500';

/** 读数行：左边一个等宽小标签，右边是用 · 隔开的条目 */
function Readout({ name, children }: { name: BilingualText; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className={`${label} sm:pt-0.5`}><LocalizedText text={name} /></dt>
      <dd className="leading-6">{children}</dd>
    </div>
  );
}

const dotted = (items: React.ReactNode[]) => items.map((item, i) => <span key={i}>{i > 0 && <span className="text-zinc-600" aria-hidden="true"> · </span>}{item}</span>);

export default function SkillsContent() {
  return (
    <div>
      <header className="mb-14 max-w-3xl">
        <h1 className="mb-6 font-mono text-4xl font-bold tracking-tight md:text-6xl">SKILLS</h1>
        <p className="text-base leading-8 text-zinc-300 md:text-lg">
          <span data-content-locale="zh">我的跨学科知识与能力难以通过单一作品或履历完整呈现，因此，我构建了这套连接技能、知识、工具与实践经历的能力索引。</span>
          <span data-content-locale="en">My interdisciplinary knowledge and capabilities cannot be fully represented by a single project or résumé, so I created this index to connect my skills, knowledge, tools and practical experience.</span>
        </p>
        <p className={`mt-6 ${label}`}>
          {skills.length} <span data-content-locale="zh">项技能</span><span data-content-locale="en">skills</span>
          {' · '}{domains.length} <span data-content-locale="zh">类能力</span><span data-content-locale="en">types</span>
          {' · '}{disciplines.length} <span data-content-locale="zh">个学科</span><span data-content-locale="en">disciplines</span>
          {' · '}<UpdatedAt date={skillsUpdatedAt} />
        </p>
      </header>

      {/* 索引：学科筛选 + 能力类型目录，合在一组分隔线里 */}
      <div className="mb-24 grid gap-10 border-y border-zinc-800 py-8 lg:grid-cols-[3fr_2fr] lg:gap-16">
        <nav aria-label="Discipline filters">
          <DisciplineFilter />
        </nav>
        <nav aria-label="Skill domains">
          <p className={`mb-4 ${label}`}>
            <span data-content-locale="zh">按能力类型浏览</span>
            <span data-content-locale="en">Browse by capability type</span>
          </p>
          <ol className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-sm text-zinc-300">
            {domains.map((domain, index) => (
              <li key={domain.id} data-disciplines={[...new Set(skills.filter((skill) => skill.domainId === domain.id).flatMap((skill) => disciplineIdsBySkillId.get(skill.id) ?? []))].join(' ')}>
                <a href={`#${domain.id}`} className="transition-colors hover:text-zinc-100 hover:underline">
                  <span className="mr-2 text-zinc-600">{pad(index + 1)}</span>
                  <LocalizedText text={domain.name} />
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="space-y-28">
        {domains.map((domain, domainIndex) => {
          const domainSkills = skills.filter((skill) => skill.domainId === domain.id);
          return (
            <section key={domain.id} id={domain.id} className="skills-domain scroll-mt-24">
              {/* 能力类型标题：和首页作品标题一样的「01 / 08」编号 + 等宽大字 */}
              <div className="mb-4 grid gap-3 border-b border-zinc-700 pb-6 md:grid-cols-[minmax(12rem,1fr)_2fr] md:gap-10">
                <h2 className="flex items-baseline gap-3 font-mono text-2xl font-bold tracking-tight md:text-3xl">
                  <span className="text-xs font-normal tracking-widest text-zinc-500">{pad(domainIndex + 1)} / {pad(domains.length)}</span>
                  <span className="uppercase"><LocalizedText text={domain.name} /></span>
                </h2>
                <p className="leading-7 text-zinc-400 md:pt-2"><LocalizedText text={domain.description} /></p>
              </div>
              <div className="divide-y divide-zinc-800">
                {domainSkills.map((skill, skillIndex) => {
                  const skillKnowledge = skill.knowledgeIds.flatMap((id) => knowledgeById.get(id) ?? []);
                  const skillTools = skill.toolIds.flatMap((id) => toolById.get(id) ?? []);
                  const skillDisciplineIds = disciplineIdsBySkillId.get(skill.id) ?? [];
                  const skillEvidence = skillEvidenceBySkillId.get(skill.id);
                  const evidenceExperience = skillEvidence?.experienceId ? experienceById.get(skillEvidence.experienceId) : undefined;
                  return (
                    <article key={skill.id} id={`skill-${skill.id}`} data-passage data-disciplines={skillDisciplineIds.join(' ')} className="grid gap-5 py-10 md:grid-cols-[minmax(12rem,1fr)_2fr] md:gap-10">
                      <div className="space-y-4">
                        <h3 className="font-mono text-lg font-medium leading-snug text-zinc-100">
                          <span className="mb-1 block text-[10px] font-normal tracking-widest text-zinc-500">{pad(domainIndex + 1)}.{pad(skillIndex + 1)}</span>
                          <LocalizedText text={skill.name} />
                        </h3>
                        {skillDisciplineIds.length > 0 && <DisciplineTags ids={skillDisciplineIds} />}
                      </div>
                      <div>
                        <p className="leading-7 text-zinc-300"><SproutedLocalized text={skill.definition} />{skillEvidence && <><span aria-hidden="true"> </span><EvidenceSentence evidence={skillEvidence} experience={evidenceExperience} /></>}</p>
                        {(skillKnowledge.length > 0 || skillTools.length > 0) && (
                          <dl className="mt-6 space-y-2 border-t border-zinc-800 pt-4 text-sm">
                            {skillKnowledge.length > 0 && <Readout name={{ zh: '知识范围', en: 'Knowledge Areas' }}><span className="text-zinc-400">{dotted(skillKnowledge.map((item) => <LocalizedText key={item.id} text={item.name} />))}</span></Readout>}
                            {skillTools.length > 0 && <Readout name={{ zh: '工具与系统', en: 'Tools and Systems' }}><span className="font-mono text-[13px] text-zinc-200">{dotted(skillTools.map((item) => <ToolName key={item.id} tool={item} />))}</span></Readout>}
                          </dl>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
