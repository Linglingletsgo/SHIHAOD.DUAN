import type { ReactNode } from 'react';
import { rhizomeIndex, segment } from '@/data/rhizome';
import type { BilingualText } from '@/data/skills/types';
import { RhizomeProvider, SproutMark } from './RhizomeLayer';

/** 一段文字：有连接的词包成 SproutMark（服务器端切分，浏览器里不需要匹配逻辑） */
export function Sprouted({ text }: { text: string }) {
  return (
    <>
      {segment(text).map((part, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <SproutMark key={i} term={part.term}>
            {part.text}
          </SproutMark>
        ),
      )}
    </>
  );
}

/** 技能页的双语文字（配合 data-content-locale 的显示切换） */
export function SproutedLocalized({ text }: { text: BilingualText }) {
  return (
    <>
      <span data-content-locale="zh">
        <Sprouted text={text.zh} />
      </span>
      <span data-content-locale="en">
        <Sprouted text={text.en} />
      </span>
    </>
  );
}

/** 页面外层：只把本页出现的词和它们的连接传给浏览器 */
export function RhizomeScope({ href, children }: { href: string; children: ReactNode }) {
  const ids = Object.keys(rhizomeIndex.terms).filter((id) => rhizomeIndex.occurrences[id]?.some((o) => o.href === href));
  const data = {
    terms: Object.fromEntries(ids.map((id) => [id, rhizomeIndex.terms[id]])),
    occurrences: Object.fromEntries(ids.map((id) => [id, rhizomeIndex.occurrences[id] ?? []])),
  };
  return <RhizomeProvider data={data}>{children}</RhizomeProvider>;
}
