import { getOpeningImages } from '@/data/openingImages';
import { getWorkCovers } from '@/data/workCovers';
import HomeView from './HomeView';

// 封面和开场图都在服务器端扫描文件夹：开发时刷新即可看到新文件，正式构建时在 build 阶段读取
export default function HomePage() {
  return <HomeView covers={getWorkCovers()} openingImages={getOpeningImages()} />;
}
