'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { DisciplineId } from '@/data/skills/types';

type DisciplineFilter = DisciplineId | 'all';
type SkillsViewContextValue = Readonly<{
  discipline: DisciplineFilter;
  setDiscipline: (discipline: DisciplineFilter) => void;
}>;

const SkillsViewContext = createContext<SkillsViewContextValue | null>(null);

export function useSkillsView() {
  const context = useContext(SkillsViewContext);
  if (!context) throw new Error('useSkillsView must be used within SkillsLanguageShell');
  return context;
}

export default function SkillsLanguageShell({ children, initialDiscipline = 'all' }: { children: ReactNode; initialDiscipline?: DisciplineFilter }) {
  const [locale, setLocale] = useState<'zh' | 'en'>('en');
  const [discipline, setDisciplineState] = useState<DisciplineFilter>(initialDiscipline);
  const setDiscipline = (value: DisciplineFilter) => {
    setDisciplineState(value);
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('discipline');
    else url.searchParams.set('discipline', value);
    window.history.replaceState(null, '', url);
  };

  return (
    <SkillsViewContext value={{ discipline, setDiscipline }}>
      <div className="skills-language-shell" data-locale={locale} data-discipline={discipline}>
        {/* 语言切换：纯文字，当前语言是黑字，另一个是灰字 */}
        <div className="mb-8 flex justify-end gap-3 font-mono text-xs tracking-widest" role="group" aria-label="Language / 语言">
          {(['en', 'zh'] as const).map((value, i) => (
            <span key={value} className="flex gap-3">
              {i > 0 && <span className="text-zinc-600" aria-hidden="true">/</span>}
              <button type="button" aria-pressed={locale === value} onClick={() => setLocale(value)} className="text-zinc-500 transition-colors hover:text-zinc-100 aria-pressed:text-zinc-100">
                {value === 'zh' ? '中文' : 'EN'}
              </button>
            </span>
          ))}
        </div>
        {children}
      </div>
    </SkillsViewContext>
  );
}
