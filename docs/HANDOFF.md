# 交接文档

> 这是本项目唯一的交接文档。更新时直接改这份，不要另建新的交接文件。
> 最后更新：2026-11-30

## 1. 先读这里

- 项目：个人作品集网站 www.dominicduan.com，Next.js 16（App Router、Turbopack）+ React 19 + Tailwind v4。
- 主机：Linux `linux-dev`，用户 `agentdev`，目录 `/home/agentdev/projects/my-nextjs-app`。不要给 `agentdev` 开 sudo。
- 远端：`git@github.com:Linglingletsgo/SHIHAOD.DUAN.git`。站点通过 Vercel 部署（`vercel.json`），推送 `main` 即触发部署。
- 用户用中文沟通，回复也用中文。

### 分支

| 分支 | 说明 |
|---|---|
| `main` | 当前线上版本：2026-11 的整体改版 + 媒体优化 + 入口预加载 + 新简介 |
| `archive/main-before-redesign` | 改版合并前的旧 `main`（`e216c8e`），只做存档 |
| `codex/plateau-archive-design-system` | 改版开发分支，已合并；本地和远端都已删除（2026-11-30） |

### 提交规则

- 只有用户明确要求时才提交 / 推送。推送 `main` 会触发线上部署。
- 本仓库设置了 `git config --local core.hooksPath .git/hooks`，用来跳过全局的 20KB 单文件大小 pre-commit hook（用户要求在本项目忽略它）。不要为了这个 hook 拆文件。
- 大文件不进 git，放在 Cloudflare R2（见第 6 节「媒体文件」）。改了它们要运行 `npm run media:sync`，并提交更新后的 `src/data/media-manifest.json`。
- 不要提交：macOS 的 `._*` 附属文件、Samba 留下的 `.smbdelete*` 占位文件（已在 `.gitignore`）、`.migration/`（611MB 的 Mac git 恢复快照，保留但忽略）。

## 2. 运行与预览

- Node 24（在 `agentdev` 用户目录），依赖用 `npm ci` 安装。
- 开发服务器跑在 tmux 会话 `my-nextjs-app-dev` 里（会话里是 shell，手动敲的命令）：
  ```
  npm run dev -- --hostname 0.0.0.0 --port 3001
  ```
  局域网预览：http://192.168.1.17:3001 。3000 端口被另一个项目（musicstemsplitter）占用。
- 重启：`tmux send-keys -t my-nextjs-app-dev C-c`，等两秒，再 `tmux send-keys -t my-nextjs-app-dev "npm run dev -- --hostname 0.0.0.0 --port 3001" Enter`。
- **改了 `src/app/globals.css` 或 `next.config.ts` 必须重启**，否则开发服务器继续提供旧的 CSS / 配置。
- `next.config.ts` 的 `allowedDevOrigins` 里有局域网 IP；IP 变了要更新，否则用 IP 打开时页面不会水合（curl 仍然返回 200，看不出来）。
- 验证页面要用真浏览器：本机有 snap 版 Chromium，可以用 `--headless=new --remote-debugging-port` 配合 CDP 脚本截图、悬停、看控制台和网络请求。snap Chromium 不能写 `/tmp`，截图放 `~/snap/chromium/common/` 下。

### 校验命令

```
npx tsc --noEmit -p .      # 类型检查
npm run -s lint            # 目前 0 错误、6 个历史警告（音乐页等，不是这次改版引入的）
npm run -s test:skills     # 技能数据 22 项测试
npm run -s build           # 生产构建
```

## 3. 站点结构

| 路径 | 文件 | 说明 |
|---|---|---|
| `/` | `src/app/page.tsx` + `Landing.tsx` | 入口页（LiquidEther 背景 + 打字名字）。点击后显示进度条，预加载首页资源再进入 `/home`（最多等 8 秒，至少显示 0.6 秒） |
| `/home` | `src/app/home/page.tsx` + `HomeView.tsx` | 开场图 + 简介；往下纯上下滚动，每屏一个 3 级作品；右侧是贯穿全高的 3D 根茎网进度条（`NetworkProgress.tsx`，React Three Fiber）：画布铺满屏高、右边伸出屏幕一截、左边缘渐隐；主根上下各延长 `EXTEND` 伸到画外，取景只按作品段（`HEIGHT`） |
| `/works` | `src/app/works/page.tsx` + `WorksRhizome.tsx` | 全屏生成式根茎图：作品 ↔ 学科的关系随机生长。可拖动节点重长根须、光标是养分、悬停显示封面（砖红「分析框」）；触屏上第一次点作品显示封面并点亮根须，第二次点才进入，点空白处收起 |
| `/skills` | `src/app/skills/*` | 双语技能索引（2026-11-30 按当前设计系统重做）：顶部等宽读数（技能数 / 类型 / 学科 / 最后更新）；学科筛选是砖红 ○/● 标签，和能力类型目录合在一个索引区；每条技能带编号、砖红学科标签（点一下就按该学科筛选）和「知识 / 工具」读数行。筛选靠 `globals.css` 里按 `data-discipline` / `data-disciplines` 隐藏的规则，只作用于带 `data-disciplines` 的 `article` / `li` |
| `/about` | `src/app/about/page.tsx` | 调色人像（分析框）+ 简介 + 联系方式列表 |
| 作品详情 | `src/app/other-works/*`、`projects/*` | 共用 `src/components/work/WorkLayout.tsx`：砖红读数（编号 / id / 学科，取自 `works.ts`）+ 等宽标题 + `summary` + 简介；`WorkSection` 分节；页脚「All works / Next」。幻墙灵根用 `ProjectPage.tsx`（视频 + 逐页图片），影片用 `FilmPlayer.tsx` |
| `/music`、`/music/album/[id]` | `src/app/music/*` | 专辑和歌词数据在 `src/data/music.ts`（两页共用）；专辑页静态生成，播放器是 `AlbumPlayer.tsx`（客户端） |
| `/research/undergraduate-thesis` | | 论文：同一套页头 + 逐页图片 |
| `/misc`、`/misc/night-moon` | `src/app/misc/*` | 杂：句子 / 随笔。**站内没有入口（用户决定不加）**，noindex |
| 404 | `src/app/not-found.tsx` | 同一套页头 |

导航：`src/components/Navigation.tsx`，sticky；在 `/home`、`/works` 上没有底色，只有链接。

## 4. 设计系统（当前）

### 颜色

- 浅灰纸面 + 黑字。实现方式是在 `src/app/globals.css` 的 `@theme` 里**把 black/white 和 zinc 灰阶整体反转**：`--color-black: #e5e5e5`（背景），`--color-white: #000`，`zinc-50…950` 从黑到浅。所以代码里 `bg-black` 是浅灰底、`text-zinc-100` 是近黑字，旧页面的类名不用改。
- 强调色只有一个：砖红 `--color-brick: #a8432a`（类名 `text-brick`、`border-brick`、`bg-brick`）。只用在「活的」东西上：学科标签、点亮的关系、流动的光点、分析框、进度条。
- 纸面质感：`body::after` 全屏叠一层 SVG 噪声（细颗粒 + 竖向纹理），`mix-blend-mode: multiply`，不挡点击。

### 字体

- 正文 Arial；等宽 Geist Mono（`font-mono`）用于名字大标题、作品标题、标签、读数。
- 名字 / 页面大标题：`font-mono text-4xl font-bold tracking-tight md:text-6xl`。
- 小标签 / 读数：`font-mono text-[10px]~xs uppercase tracking-widest`（或 `tracking-[0.18em]`）。

### 「分析框」

作品页悬停预览和 About 人像共用的视觉语言：细砖红外框 + 四角加粗角标 + 四边中点刻度 + 框上下的等宽读数（编号 / id / 学科 / 比例 / 坐标）。作品页的出现时还有一条扫描线。

- 作品页预览样式开关：`WorksRhizome.tsx` 里的 `PREVIEW_STYLE`，`'frame'`（分析框，当前）或 `'feather'`（羽化遮罩，旧方案，代码保留）。

### 动效原则

- 不做进场动画和花哨悬停（About 页的倾斜卡片、联系方式滑动等都已删除）。
- 保留的动效都和内容有关：根茎生长、光点流动、首页作品的缩放和模糊背景、3D 进度条、入口进度条。
- 都尊重 `prefers-reduced-motion`。

## 5. 内容怎么改

### 作品数据：`src/data/works.ts`

每个作品：`id`、`title`、`summary`、`href`（`external: true` 表示站外链接）、`disciplines`（学科，决定根茎连线）、`importance`。

- `importance` 1–3：决定作品页标签 / 节点 / 预览的大小；**3 级作品出现在首页**，顺序 = 数组顺序。当前首页顺序：GLITCH IN THE HIVE → LCF CC SonySIE Project → Obfuscation Identity Archive → Laura Korinth Archive → 幻 → 墙 → 根。
- `preview`（可选，作品页预览的截取）：`shape: 'oval' | 'wide'`（只在羽化遮罩样式下有效）、`zoom ≥ 1`、`x` / `y`（0–1，放大中心）。
- 学科短名在同文件的 `disciplineShortName`；完整名在 `src/data/skills/disciplines.json`。

### 作品封面：`public/images/covers/`

规则写在 `src/data/workCovers.ts`（服务器端扫描文件夹，放文件刷新就生效）：

- 文件名 = 作品 id，例如 `huan.mp4`、`qiang.webp`。
- **封面视频（mp4 / webm）不进 git**：放进文件夹后，本地开发刷新就能看到；要上线必须运行 `npm run media:sync`（上传到 R2 并更新清单），然后提交清单。线上构建时文件夹里没有视频，`workCovers.ts` 靠 `src/data/media-manifest.json` 知道有哪些视频。静态图（占位图等）仍在 git 里、走 next/image。
- 支持 mp4 / webm / gif / webp / avif / png / jpg。同一作品多个格式时：**视频 > GIF > 静态图**。
- 视频旁放一张同名静态图作为占位图（poster），首页模糊背景也用它。
- 多段视频：`id_1.mp4`、`id_2.mp4`… 按编号依次播放并循环；占位图仍叫 `id.webp`。
- 地址自动带 `?v=修改时间`，替换同名文件后不会拿到缓存旧图。
- 首页的视频封面只在接近视口时才加载（`src/components/CoverMedia.tsx`）。

视频封面的处理惯例（用户把 `.mov` / HEVC 原片放进封面文件夹后，由 agent 转换）：

- 转 H.264 mp4、去音轨、30fps 左右、宽 1600px 左右（不放大）、`-movflags +faststart`，CRF 22–28 对比后取肉眼无损的最小档。
- 录屏要裁掉菜单栏 / 浏览器栏 / Dock；用户要求过「不要裁，上下加黑边」时用 `pad`（注意全范围色彩的源要先 `format=gbrp` 再画黑块，否则黑色会变成深灰）。
- 循环：连续运镜用正放 + 倒放（ping-pong）；有固定运动方向的（鸟群、流体）用结尾交叉淡化到开头；本身是剪辑的直接循环。
- 占位图用视频第一帧（WebP）。
- 原片移到 `~/cover-sources/`，不要留在 `public/`（会被部署、也能被下载）。

### 完整影片（站内播放，2026-12-01 起）

GLITCH IN THE HIVE、SonySIE（Demo + Visual showcase）的完整影片在站内播放（`src/components/FilmPlayer.tsx`），YouTube 只留播放器下方的小链接（SonySIE 的 YouTube 对应 Visual showcase）。文件在 `public/videos/`（R2，`npm run media:sync`），占位图是同名 `-poster.webp`。

- 原片在外接盘 Acasis：GLITCH `/media/agentdev/Acasis/1学业相关/_FashionFutures/RIF/filmclips/output/final/fullcredits/GLITCH_IN_THE_HIVE.mp4`；SonySIE `…/_FashionFutures/CC/general/video/sonysiedemovideo.mp4`、`VisualShowcase.mov`（都是 4K HEVC 10-bit）。
- 网页版：1080p H.264 `-preset slow`、yuv420p、bt709 标记、音频直接拷贝（原片是 AAC 320k）、`+faststart`，帧率保持原片。
- 码率：普通实拍用 CRF 21（GLITCH 2:36 → 86MB）。满屏噗点 / 粒子的生成式画面用 CRF 会爆到 40–70Mbps，要加上限：Showcase `-crf 23 -maxrate 12M -bufsize 24M`（136MB），Demo 噗点太密，12M 会糊，用 `-crf 20 -maxrate 20M -bufsize 40M`（195MB）。换片子时截同一帧局部和原片并排对比再定。

### 首页开场图：`public/images/opening/`

文件夹里的图随机顺序轮播（`src/data/openingImages.ts` + `HomeView.tsx` 的 `OpeningCarousel`）；只有一张时不轮播。当前只有 `themachine - 00000008.webp`。之前挑过的 6 张候选在 `~/cover-sources/opening-candidates/`。

### 首页简介

`HomeView.tsx` 顶部的 `introCopy`（字符串数组，每项一段）目前是空的，等用户提供文案。简介行是「Arts · Product · Design · Technology」（首页、About、两处 metadata 描述共四处）。

### About 人像

`public/images/about/portrait-mono-brick.webp`：原图 `~/cover-sources/about/photo.JPG`，用 `~/cover-sources/about/grade.py`（纯 PIL）调色，方案 B「单色 + 暖色染砖红」；A（纯单色）、C（黑-砖红-纸灰三色）的成品也在那个文件夹。换图时用新文件名（next/image 的压缩缓存按文件名记）。

### PDF 文档：逐页图片

项目页（幻 / 墙 / 灵 / 根）和论文页不再嵌入 PDF（浏览器 PDF 插件糊、卡），改成把每页渲染成图片竖向滚动：`src/components/DocPages.tsx`，图片在 `public/docs/<name>/`（`01-<大宽度>.webp`、`01-<小宽度>.webp`，用 `<img srcset>`，不走 next/image，不占 Vercel 图片优化额度；前两页立即加载，其余懒加载）。

- 生成：`python3 scripts/pdf-to-pages.py <file.pdf> <name> <大宽度> <小宽度> [--text]`。幻灯片用 `2400 1200`；论文这类文字文档用 `1600 900 --text`（大图无损 WebP，文字页无损反而更小更清楚）。
- 页数和宽高比写在页面里（`doc={{ dir, pages, widths, aspect }}`），换 PDF 后页数变了要一起改。
- 项目 PDF 原件已移到 `~/cover-sources/originals/public/pdfs/`；论文 PDF 仍在 `public/pdfs/`，论文页上有「打开 PDF」链接。

### 技能页更新日期

`src/data/skills/meta.json` 的 `updatedAt`（YYYY-MM-DD）。改技能数据时一起更新；`.agent/skills/curate-skills-inventory/` 的流程里已经写了这一步。

## 6. 性能

- 所有图片原图已转 WebP 并限制尺寸（GLITCH 剧照 2560px、音乐封面 ≤2000px、开场图 3840px）。`next.config.ts` 里 `images.formats` 优先 AVIF。
- 项目页视频（`public/videos/huan.mp4`、`WaveSync.mp4`）是重新压缩的网页版（约 15MB，带声音），配 WebP 占位图；和音频一样放在 R2。
- `images.qualities: [50, 75, 90]`、`images.localPatterns: [{ pathname: '/**' }]`（允许封面地址带 `?v=`）。
- 入口页预加载首页资源（见第 3 节）。直接打开 `/home` 不经过预加载。
- 音频（约 94MB MP3）是点开才加载。PDF 改成逐页图片（见第 5 节），共约 37MB，按需懒加载。

### 媒体文件：Cloudflare R2（2026-12-01 起）

- 网页继续放 Vercel；大文件放在 R2 存储桶 `dominicduan-media`，公开域名 `https://media.dominicduan.com`（域名在 Cloudflare 上，R2 绑定了自定义域名）。
- 放在 R2 上的：`public/audio/`、`public/videos/`、`public/docs/`、`public/images/covers/*.mp4|webm`。这些路径在 `.gitignore` 里，**本地这份 + R2 那份就是全部副本**（原片另在 `~/cover-sources/`）。论文 PDF（`public/pdfs/`）仍在 git 里、由 Vercel 提供，因为要 `X-Robots-Tag: noindex` 头。
- 代码里统一用 `mediaUrl('/audio/…')`（`src/lib/media.ts`）：开发环境返回原路径（开发服务器直接读 `public/`），生产构建指向 `media.dominicduan.com`。`NEXT_PUBLIC_MEDIA_BASE` 可以覆盖（设成空字符串 = 生产构建也用本地文件）。
- 同步：`npm run media:sync`（`scripts/media-sync.mjs`，无依赖，自己算 S3 签名）。按修改时间增量上传，`--dry` 只列出、`--all` 全部重传、`--prune` 删除 R2 上本地已经没有的。会写 `src/data/media-manifest.json`，要提交。
- 缓存：封面视频地址带 `?v=修改时间`，R2 上设一年 + immutable；其他文件缓存一天（替换同名文件最多一天生效，急的话在 Cloudflare 里清缓存）。R2 根目录有 `robots.txt` 禁止收录。
- 凭据：`~/.config/dominicduan/r2.env`（权限 600；R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET），token 只有这个存储桶的读写权限。不要打印、不要提交。
- 全站的 `Cross-Origin-Embedder-Policy: require-corp` 已去掉（它会挡住 media 域名上的视频 / 音频 / 图片，站内也没有需要它的功能）；COOP 保留。
- 验证线上效果的办法：把 `git ls-files -co --exclude-standard` 的文件复制到临时目录，`npm ci` 后 `next build && next start`，这和 Vercel 看到的一样（没有大文件）。

### 文中发芽（rhizome sprouts）——原型，在 `rhizome-sprouts` 分支（2026-12-01，未合并）

把全站文字里指向别处的词连起来：词后面有砖红 ○ 的虚线下划线，悬停 / 轻点后从词长出根须，连到页边面板里这个词在其他页面的原句；点片段跳到那一页那一段（`?sprout=词#锚点`），段落闪一下、词标成砖红。

- 数据：`src/data/rhizome.ts`。词表 = 技能数据里的工具 + 作品名（中文单字标题用英文别名）+ `CONCEPTS` 概念词（针织、隐含碳、自由、欲望、意识、故乡、灵魂……，中文单字不收）。段落登记表 = 作品一句话说明、GLITCH 简介、Sony 介绍、服装项目说明（`src/data/workTexts.ts`）、论文摘要、技能定义 / 证据 / 工具。**音乐（专辑、歌词）不进索引**（用户 2026-12-01 决定）。构建时扫描，至少两处出现才标出来；概念词表里有些词目前只在歌词里出现，会被自动过滤掉。
- 渲染：`src/components/rhizome/Sprouted.tsx`（服务器端切分文字；`RhizomeScope` 只把本页出现的词传给浏览器）、`RhizomeLayer.tsx`（词、面板、根须、目标高亮）。能连到别的页面的词带砖红 ○；只在本页内部连接的词只有淡灰虚线。
- 技能页切到中文时，面板用中文片段和中文技能名。
- 同一个词在一页里只有第一次出现带下划线，后面的出现是普通文字（仍可被目标高亮）。
- 概念词第二批（2026-12-01）：中国、文化、民族、信仰、纺织、服装、摄影、建模与渲染、声音、交互、实时、表演、传感器、大脑、进化、情绪。跨页面连接的词共 34 个。

### 越界的根（A）——同一分支

`src/components/rhizome/RhizomeEdges.tsx`：
- `EdgeRoots`：桌面端（≥1024px）每页最多 3 条细根，从页内跨页连接的词沿文字底线伸到屏幕左 / 右边缘，根尖贴边写着目标页（作品页优先，按目标页去重）。悬停根尖变实并显示目标片段，点击后跳过去。发芽面板打开时变暗。
- `ArrivalRoot`：跳转前 `rememberArrival(边, 高度, 词)` 存进 sessionStorage；新页面挂载时从相反的边缘、同一高度长出一条根到目标词（无锚点时到页面标题），约 3.4 秒后淡去。手机端从底部进来。发芽面板里的跳转也会留下这条根。
- 记录只在页面挂载时读一次、并存在组件实例上（出发页在跳转瞬间也会看到网址变化；开发模式下副作用会执行两遍）。

## 7. 素材存档（仓库外）

`~/cover-sources/`：

- `originals/`：被替换 / 删除的原文件，按原 `public/` 路径存放（4K PNG 剧照、PNG 音乐封面、原 .mov / 大 .mp4 等）。
- 封面视频原片（`.mov`、HEVC 等）、`about/`（人像原图、调色脚本和 A/B/C 成品）、`opening-candidates/`。

## 8. 已知问题与待办

- [ ] 首页简介文案 `introCopy` 待用户提供。
- [ ] RightClick 没有封面。
- 封面的小瑕疵（SonySIE 源只有 1280px、Obfuscation 录屏有鼠标指针、GLITCH 第 1 段带烧录字幕）：用户 2026-11-30 说不需要处理。
- [ ] `public/images/covers/.smbdelete…`（32MB）是 Samba 删除占用文件时留下的占位，已被 git 忽略；共享盘释放后手动删除。
- 全站页面已按当前设计系统统一（2026-12-01）：作品详情、音乐、论文、杂、404。旧的 PDFViewer、SpotlightCard 已删除。
- 旧的 `docs/design-system.md`（记录改版前的纯黑设计）已删除，当前设计系统见第 4 节。
