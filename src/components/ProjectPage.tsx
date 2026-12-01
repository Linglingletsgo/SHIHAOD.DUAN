import DocPages, { type DocSource } from './DocPages';
import { RhizomeScope, Sprouted } from './rhizome/Sprouted';
import FilmPlayer from './FilmPlayer';
import { WorkFooter, WorkHeader, WorkMain, WorkSection, workById } from './work/WorkLayout';

/** 服装项目页（幻 / 墙 / 灵 / 根）：页头 + 可选视频 + PDF 拆成的逐页图片（作品集页面） */
export default function ProjectPage({
  id,
  description,
  videoUrl,
  videoPoster,
  videoMeta,
  doc,
}: {
  /** src/data/works.ts 里的作品 id，页头的标题、学科、说明都从那里取 */
  id: string;
  description?: string;
  videoUrl?: string;
  videoPoster?: string;
  videoMeta?: string;
  doc?: DocSource;
}) {
  return (
    <RhizomeScope href={workById(id)?.work.href ?? '/works'}>
    <WorkMain width="max-w-6xl">
      <WorkHeader id={id}>
        {description && (
          <p id="description" data-passage>
            <Sprouted text={description} />
          </p>
        )}
      </WorkHeader>

      {videoUrl && videoPoster && <FilmPlayer src={videoUrl} poster={videoPoster} title="Film" meta={videoMeta} />}

      {doc && (
        <WorkSection label={`Portfolio · ${doc.pages} pages`}>
          <DocPages doc={doc} label={workById(id)?.work.title ?? id} sizes="(min-width: 1200px) 1152px, calc(100vw - 48px)" />
        </WorkSection>
      )}

      <WorkFooter id={id} />
    </WorkMain>
    </RhizomeScope>
  );
}
