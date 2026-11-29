import { getOpeningImages } from '@/data/openingImages';
import { getWorkCovers } from '@/data/workCovers';
import { works } from '@/data/works';
import Landing, { type HomePreload } from './Landing';

/** 入口页：点击后先预加载首页的关键资源（开场图、第一个作品的封面和视频），再进入首页 */
export default function EntryPage() {
  const covers = getWorkCovers();
  const firstWork = works.find((work) => work.importance === 3);
  const cover = firstWork ? covers[firstWork.id] : undefined;
  const preload: HomePreload = {
    openingImages: getOpeningImages(),
    // 首页第一屏作品：模糊背景用的静态图 + 第一段视频（静态图封面就只有图）
    firstCoverStill: cover ? (cover.type === 'video' ? cover.poster : cover.src) : undefined,
    firstCoverVideo: cover?.type === 'video' ? (cover.playlist?.[0] ?? cover.src) : undefined,
  };
  return <Landing preload={preload} />;
}
