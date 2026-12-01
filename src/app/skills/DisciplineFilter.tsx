'use client';

import disciplineData from '@/data/skills/disciplines.json';
import skillDisciplineData from '@/data/skills/skill-disciplines.json';
import type { Discipline, DisciplineId } from '@/data/skills/types';
import { disciplineShortName } from '@/data/works';
import { useSkillsView } from './SkillsLanguageShell';

const disciplines = disciplineData as readonly Discipline[];
const skillDisciplines = skillDisciplineData as readonly Readonly<{ skillId: string; disciplineIds: readonly DisciplineId[] }>[];
const totalSkillCount = new Set(skillDisciplines.map((item) => item.skillId)).size;
const skillCountByDiscipline = new Map(disciplines.map((item) => [item.id, skillDisciplines.filter((mapping) => mapping.disciplineIds.includes(item.id)).length]));

/** 学科标签的统一样式：和作品页根茎图上的学科标签一样，砖红等宽大写，○ 未选 / ● 已选 */
const tagClass = 'font-mono text-[10px] uppercase tracking-widest text-brick transition-opacity';

/** 筛选器：一行砖红学科标签，后面是该学科的技能数 */
export default function DisciplineFilter() {
  const { discipline, setDiscipline } = useSkillsView();
  const filters: readonly (DisciplineId | 'all')[] = ['all', ...disciplines.map((item) => item.id)];
  const selectedDiscipline = discipline === 'all' ? undefined : disciplines.find((item) => item.id === discipline);
  const selectedCount = discipline === 'all' ? totalSkillCount : skillCountByDiscipline.get(discipline) ?? 0;

  return (
    <div>
      <p className="mb-4 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
        <span data-content-locale="zh">按学科查看</span>
        <span data-content-locale="en">Browse by discipline</span>
      </p>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {filters.map((id) => {
          const item = id === 'all' ? undefined : disciplines.find((candidate) => candidate.id === id);
          const count = id === 'all' ? totalSkillCount : skillCountByDiscipline.get(id) ?? 0;
          const selected = discipline === id;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setDiscipline(id)}
                className={`${tagClass} text-left hover:opacity-100 ${selected || discipline === 'all' ? 'opacity-100' : 'opacity-45'}`}
              >
                <span aria-hidden="true">{selected ? '●' : '○'} </span>
                {id === 'all' ? <><span data-content-locale="zh">全部</span><span data-content-locale="en">All</span></> : item && <><span data-content-locale="zh">{item.name.zh}</span><span data-content-locale="en">{disciplineShortName[item.id] ?? item.name.en}</span></>}
                <span className="ml-1.5 text-zinc-500" aria-hidden="true">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">
        <span data-content-locale="zh">{discipline === 'all' ? '已显示全部技能' : `已选择${selectedDiscipline?.name.zh}`}，共{selectedCount}项。</span>
        <span data-content-locale="en">{discipline === 'all' ? 'All skills shown' : `${selectedDiscipline?.name.en} selected`}. {selectedCount} skills shown.</span>
      </p>
    </div>
  );
}

/** 技能条目上的学科标签：点一下按这个学科筛选，再点取消 */
export function DisciplineTags({ ids }: { ids: readonly DisciplineId[] }) {
  const { discipline, setDiscipline } = useSkillsView();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
      {ids.map((id) => {
        const item = disciplines.find((candidate) => candidate.id === id);
        if (!item) return null;
        const selected = discipline === id;
        return (
          <li key={id}>
            <button type="button" aria-pressed={selected} onClick={() => setDiscipline(selected ? 'all' : id)} className={`${tagClass} text-left hover:underline`}>
              <span aria-hidden="true">{selected ? '●' : '○'} </span>
              <span data-content-locale="zh">{item.name.zh}</span>
              <span data-content-locale="en">{disciplineShortName[id] ?? item.name.en}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
