import Link from 'next/link';
import { disciplineIdsBySkillId, domains, experienceById, knowledgeById, skillEvidenceBySkillId, skills, skillsUpdatedAt, toolById } from '@/data/skills';
import type { BilingualText, Experience, SkillEvidence, SkillTool } from '@/data/skills/types';
import DisciplineFilter from './DisciplineFilter';

function LocalizedText({ text }: { text: BilingualText }) {
  return <><span data-content-locale="zh">{text.zh}</span><span data-content-locale="en">{text.en}</span></>;
}

function EvidenceAnchor({ experience, children, locale }: { experience: Experience; children: string; locale: 'zh' | 'en' }) {
  const className = 'underline decoration-zinc-600 underline-offset-4 hover:decoration-zinc-200';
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
    <p className="mt-6 font-mono text-xs uppercase tracking-widest text-zinc-500">
      <time dateTime={date}>
        <span data-content-locale="zh">最后更新 {year} 年 {month} 月 {day} 日</span>
        <span data-content-locale="en">Last updated {day} {months[month - 1]} {year}</span>
      </time>
    </p>
  );
}

function ToolName({ tool }: { tool: SkillTool }) {
  return tool.label ? <LocalizedText text={tool.label} /> : tool.name;
}

export default function SkillsContent() {
  return (
    <div>
      <header className="mb-16 max-w-3xl">
        <h1 className="mb-5 font-mono text-4xl font-bold tracking-tight text-white md:text-6xl">SKILLS</h1>
        <p className="text-base leading-8 text-zinc-300 md:text-lg">
          <span data-content-locale="zh">我的跨学科知识与能力难以通过单一作品或履历完整呈现，因此，我构建了这套连接技能、知识、工具与实践经历的能力索引。</span>
          <span data-content-locale="en">My interdisciplinary knowledge and capabilities cannot be fully represented by a single project or résumé, so I created this index to connect my skills, knowledge, tools and practical experience.</span>
        </p>
        <UpdatedAt date={skillsUpdatedAt} />
      </header>

      <DisciplineFilter />

      <nav className="mb-20 border-y border-zinc-800 py-6" aria-label="Skill domains">
        <p className="mb-4 font-mono text-xs uppercase tracking-widest text-zinc-500">
          <span data-content-locale="zh">按能力类型浏览</span>
          <span data-content-locale="en">Browse by capability type</span>
        </p>
        <ol className="grid gap-x-8 gap-y-3 font-mono text-sm text-zinc-400 sm:grid-cols-2 lg:grid-cols-4">
          {domains.map((domain, index) => (
            <li key={domain.id} data-disciplines={[...new Set(skills.filter((skill) => skill.domainId === domain.id).flatMap((skill) => disciplineIdsBySkillId.get(skill.id) ?? []))].join(' ')}><a href={`#${domain.id}`} className="transition-colors hover:text-white"><span className="mr-2 text-zinc-600">{String(index + 1).padStart(2, '0')}</span><LocalizedText text={domain.name} /></a></li>
          ))}
        </ol>
      </nav>

      <div className="space-y-24">
        {domains.map((domain, domainIndex) => {
          const domainSkills = skills.filter((skill) => skill.domainId === domain.id);
          return (
            <section key={domain.id} id={domain.id} className="skills-domain scroll-mt-24">
              <div className="mb-10 grid gap-3 border-b border-zinc-800 pb-6 md:grid-cols-[5rem_1fr_2fr]">
                <span className="font-mono text-sm text-zinc-600">{String(domainIndex + 1).padStart(2, '0')}</span>
                <h2 className="font-mono text-2xl font-semibold text-white"><LocalizedText text={domain.name} /></h2>
                <p className="leading-7 text-zinc-400"><LocalizedText text={domain.description} /></p>
              </div>
              <div className="divide-y divide-zinc-800">
                {domainSkills.map((skill) => {
                  const skillKnowledge = skill.knowledgeIds.map((id) => knowledgeById.get(id)).filter(Boolean);
                  const skillTools = skill.toolIds.map((id) => toolById.get(id)).filter(Boolean);
                  const skillEvidence = skillEvidenceBySkillId.get(skill.id);
                  const evidenceExperience = skillEvidence?.experienceId ? experienceById.get(skillEvidence.experienceId) : undefined;
                  return (
                    <article key={skill.id} data-disciplines={(disciplineIdsBySkillId.get(skill.id) ?? []).join(' ')} className="grid gap-5 py-9 md:grid-cols-[minmax(12rem,1fr)_2fr]">
                      <div><h3 className="text-xl font-medium text-zinc-100"><LocalizedText text={skill.name} /></h3></div>
                      <div>
                        <p className="mb-5 leading-7 text-zinc-300"><LocalizedText text={skill.definition} />{skillEvidence && <><span aria-hidden="true"> </span><EvidenceSentence evidence={skillEvidence} experience={evidenceExperience} /></>}</p>
                        {(skillKnowledge.length > 0 || skillTools.length > 0) && <div className="mb-4 space-y-3 text-xs">
                          {skillKnowledge.length > 0 && <div className="flex flex-wrap gap-2"><span className="sr-only"><span data-content-locale="zh">知识范围：</span><span data-content-locale="en">Knowledge Areas: </span></span>{skillKnowledge.map((item) => item && <span key={item.id} className="rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-zinc-500"><LocalizedText text={item.name} /></span>)}</div>}
                          {skillTools.length > 0 && <div className="flex flex-wrap gap-2 font-mono"><span className="sr-only"><span data-content-locale="zh">工具与系统：</span><span data-content-locale="en">Tools and Systems: </span></span>{skillTools.map((item) => item && <span key={item.id} className="rounded-full border border-zinc-600 px-3 py-1 text-zinc-200"><ToolName tool={item} /></span>)}</div>}
                        </div>}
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
