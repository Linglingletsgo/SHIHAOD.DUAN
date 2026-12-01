import type { Metadata } from 'next';
import Link from 'next/link';
import { WorkMain } from '@/components/work/WorkLayout';

export const metadata: Metadata = { title: '杂 | Shihao D. Duan', robots: { index: false } };

/*
 * 杂：零散的句子和诗，左右错落排列；最后一条链接到「夜月沉入我的海」。
 * 站内没有入口（用户决定不加），只能直接打开 /misc。
 */
// 在这里编辑文本内容；最后一条会变成指向 /misc/night-moon 的链接
const writings = [
  {
    id: 1,
    content: `你是神
你长在谁的眼里
`
  },
  {
    id: 2,
    content: `翻遍了神的历史
还是找不到你眼里那光的来历——
人创造的神创造了人
——我创造了她
还是她创造了我追逐的信仰
`
  },
  {
    id: 3,
    content: `闲年，
永夜、凉风、厚雪
篝火、银河、北极光
十七、八岁的我和你
`
  },
  {
    id: 4,
    content: `“看。”
“那里有个月亮，
别人都不知道，
只有你知道。”
“这句话说的好好啊。”
（笑）
`
  },
  {
    id: 5,
    content: `高考结束了
我们要离开这个城市了
奶奶要回老家了
她说要去见几个朋友
可能是这辈子最后一面了
`
  },
  {
    id: 6,
    content: `我在两处思念你
    碧落和黄泉
    我没去过人间
    不知道如何爱你
`
  },
  {
    id: 7,
    content: `我想要朋友无需多言，我想要志得意满，我想要过浪漫的生活。
    时也命也，有时终须有。
`
  },
  {
    id: 8,
    content: `保持冷静，保持冷漠，力争上游。`
  },
  {
    id: 9,
    content: `夜月沉入我的海`
  },


];

const pad = (n: number) => String(n).padStart(2, '0');

export default function MiscPage() {
  const items = writings.slice(0, -1);
  const last = writings[writings.length - 1];
  return (
    <WorkMain width="max-w-4xl">
      <p className="mb-16 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">■ 杂 · {items.length} fragments</p>
      <ol className="space-y-16">
        {items.map((writing, index) => (
          <li key={writing.id} className={`flex ${index % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
            <div className="max-w-md border-l border-zinc-700 pl-5">
              <p className="mb-3 font-mono text-[10px] tracking-widest text-zinc-500">{pad(index + 1)}</p>
              <p className="whitespace-pre-line text-lg leading-8 text-zinc-200">{writing.content.trim()}</p>
            </div>
          </li>
        ))}
      </ol>
      {last && (
        <p className="mt-24 text-center">
          <Link href="/misc/night-moon" className="font-mono text-lg text-zinc-100 underline decoration-zinc-600 underline-offset-8 transition-colors hover:decoration-zinc-100">
            {last.content} →
          </Link>
        </p>
      )}
    </WorkMain>
  );
}
