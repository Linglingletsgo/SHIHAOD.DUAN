'use client';

import { useState } from 'react';
import DocPages from '@/components/DocPages';

/** 论文逐页图片（scripts/pdf-to-pages.py … 1600 900 --text 生成），原 PDF 仍可单独打开 */
const versions = [
  {
    id: 'zh',
    label: '中文原版',
    openLabel: 'Open Chinese PDF / 打开中文 PDF',
    url: '/pdfs/undergraduate-thesis-embodied-carbon.pdf',
    doc: { dir: '/docs/thesis-zh', pages: 85, widths: [900, 1600], aspect: [1600, 2263] },
  },
  {
    id: 'en',
    label: 'English',
    openLabel: 'Open English PDF / 打开英文 PDF',
    url: '/pdfs/undergraduate-thesis-embodied-carbon-en.pdf',
    doc: { dir: '/docs/thesis-en', pages: 66, widths: [900, 1600], aspect: [1600, 2263] },
  },
] as const;

export default function ThesisPdfPreview() {
  const [selectedId, setSelectedId] = useState<(typeof versions)[number]['id']>('zh');
  const selectedVersion = versions.find((version) => version.id === selectedId) ?? versions[0];

  return (
    <section aria-label="Thesis pages">
      <div className="mb-8 flex flex-col gap-4 font-mono text-xs tracking-widest sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3" role="group" aria-label="Thesis language">
          {versions.map((version, i) => (
            <span key={version.id} className="flex gap-3">
              {i > 0 && <span className="text-zinc-600" aria-hidden="true">/</span>}
              <button
                type="button"
                aria-pressed={selectedId === version.id}
                onClick={() => setSelectedId(version.id)}
                className="text-zinc-500 transition-colors hover:text-zinc-100 aria-pressed:text-zinc-100"
              >
                {version.label}
              </button>
            </span>
          ))}
          <span className="text-zinc-600">· {selectedVersion.doc.pages} pp.</span>
        </div>
        <a href={selectedVersion.url} target="_blank" rel="noreferrer" className="text-zinc-500 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-100">
          {selectedVersion.openLabel}
        </a>
      </div>

      <DocPages
        key={selectedVersion.id}
        doc={selectedVersion.doc}
        label={selectedVersion.label}
        sizes="(min-width: 1024px) 896px, calc(100vw - 48px)"
        className="mx-auto max-w-4xl"
      />
    </section>
  );
}
