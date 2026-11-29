# 现有设计系统（整理自线上版本 `221224e`）

本文只记录站点**现在实际在用**的样式，不引入新风格。改动时以此为基线。

## 1. 颜色

纯黑底 + Tailwind `zinc` 灰阶，无品牌色。

| 角色 | 实际用法 | 出现位置 |
|---|---|---|
| 页面背景 | `bg-black`（`--background: #000`） | 所有页面 |
| 主文字 / 标题 | `text-zinc-100` 与 `text-white` 混用 | 标题、导航 Logo |
| 正文 | `text-zinc-300` | 项目简介、技能定义 |
| 次要文字 | `text-zinc-400` | 副标题、链接默认态 |
| 标签 / 说明 | `text-zinc-500` | eyebrow、credits 角色名 |
| 最弱 | `text-zinc-600` | 序号、计数 |
| 分隔线 | `border-zinc-800` | 区块分隔、卡片边框 |
| 选中态边框 | `border-zinc-200` | 筛选、语言切换 |
| 面板 | `bg-zinc-800/30`（杂）、`bg-zinc-800/50`（音乐）、`bg-zinc-800`（图标底、导航选中） | |

例外：
- `PDFViewer` 的降级链接用了 `text-blue-400`
- 音乐页 SpotlightCard 用了青色光斑 `rgba(0,229,255,0.2)`
- `SpotlightCard.css` 写死了 `#111 / #222 / #333`

## 2. 字体

- 正文：`body` 的 `font-family: Arial, Helvetica, sans-serif`。虽然加载了 Geist Sans，但几乎没用上（`font-sans` 只出现 1 次）。
- 等宽：Geist Mono（`font-mono`，27 处），用于作品标题、项目正文、标签、按钮，是站点最主要的识别特征。
- 首页 / 关于 / 音乐 / 论文的标题是 Arial 粗体，作品页和技能页的标题是 Mono 粗体。

### 字号层级（实际出现）

| 层级 | 类名 | 位置 |
|---|---|---|
| Landing | `text-6xl md:text-8xl font-bold tracking-tight` | `/` |
| 页面标题 A | `text-4xl md:text-6xl font-bold font-mono` | Glitch / Sony / WaveSync / Skills |
| 页面标题 B | `text-4xl font-bold font-mono` | 幻 / 墙 / 灵 / 根（PDFViewer） |
| 页面标题 C | `text-4xl font-bold`（无 mono） | About / Music |
| 页面标题 D | `text-3xl md:text-5xl font-semibold` | 论文 |
| 分区标题 | `text-2xl md:text-3xl font-bold font-mono` | 首页 PORTFOLIO / FASHION LAB |
| | `text-xl font-bold font-mono` | Glitch FOOTAGE |
| | `font-mono text-2xl font-semibold` | Skills 领域 |
| 正文 | `text-lg leading-relaxed text-zinc-300 font-mono` | 作品简介 |
| | `leading-7 text-zinc-300` | Skills、论文 |
| Eyebrow | `font-mono text-xs uppercase tracking-widest text-zinc-500` | Skills；论文用 `tracking-[0.2em]` |

## 3. 布局

| 容器 | 页面 |
|---|---|
| `max-w-2xl`，`pt-32` | 首页 |
| `max-w-4xl`，`py-16` | About、Glitch、Sony、WaveSync |
| `max-w-4xl`，`py-12` | 杂、夜月 |
| `max-w-5xl`，`pt-20 md:pt-28` | 论文 |
| `max-w-6xl`，`pt-20 md:pt-28` | Skills |
| `max-w-7xl`，`py-8` / `py-12` | 幻墙灵根、音乐、导航 |

- 水平内边距有三种：`px-4`、`px-4 sm:px-6 lg:px-8`、`px-6 md:px-10`
- 区块分隔：`border-t border-zinc-800 pt-8`（作品页），`border-y … py-6`（Skills 导航）
- 标题对齐：大多左对齐（提交 51bbee3），只有 WaveSync 还是居中

## 4. 组件模式

| 模式 | 样式 | 位置 |
|---|---|---|
| 胶囊链接 | `rounded-full border border-zinc-800 bg-zinc-900/50 px-6 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white hover:scale-105` | 「在 YouTube 上观看 →」 |
| 胶囊筛选 | `rounded-full border border-zinc-800 px-3 py-2 font-mono text-xs`，选中为 `aria-pressed:border-zinc-200` | Skills 学科 |
| 方角切换 | `rounded border border-zinc-700 px-3 py-2 font-mono text-xs`，选中同上 | Skills 语言、论文版本 |
| 标签 | `rounded-full border px-2~3 py-0.5~1 text-[10px]~xs` | 首页悬停标签、Skills 知识/工具 |
| 导航项 | `rounded-md px-3 py-2 text-sm`，选中为 `bg-zinc-800` | 导航 |
| 下划线链接 | `underline decoration-zinc-600/700 underline-offset-4` | Skills 证据、论文 |
| 文本卡 | `bg-zinc-800/30 rounded-lg p-6 max-w-md`，左右交错 | 杂、夜月 |
| 媒体框 | `border border-zinc-800 bg-zinc-900`，无圆角 | Glitch 剧照 |
| | `rounded-lg shadow-lg` | 视频 |

圆角共四档：`rounded`、`rounded-md`、`rounded-lg`、`rounded-full`，没有统一规则。

## 5. 动效

- 入场：framer-motion `initial={{opacity:0, y:20|30}}`，`duration 0.6|0.8`，按 0.1~0.2s 递增延迟
- 悬停：`scale 1.05` / `1.02`、`y:-2|-5`、`x:5`
- 文字：DecryptedText（首页）、TextType（Landing）
- 背景：LiquidEther（Landing）
- 全站鼠标拖尾 SplashCursor 已于 2026-11-28 删除

## 6. 待统一（暂未改，等指示再动代码）

已定（2026-11-28）：
- 页面标题统一为 A：`text-4xl md:text-6xl font-bold font-mono`
- 正文保留 Arial；没用上的 Geist Sans 可以删掉
- 颜色会重新定，第 1 节的例外先不处理

未定：
1. 标题主色 `text-white` 与 `text-zinc-100` 二选一（等新配色一起定）
2. 容器宽度和上下边距六种组合 → 收成「阅读页 / 宽页」两档
3. 方角切换与胶囊筛选：是否统一形状
4. WaveSync 标题居中 → 是否跟其他页一样左对齐
