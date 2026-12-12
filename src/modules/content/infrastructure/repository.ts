import {Prisma,type PrismaClient} from '@prisma/client';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import {bumpPublicReadVersion} from '../../operations/public-read-version';
import {parseTourDraft,parseTourPublication,tourPublicationSchema} from '../../tours/domain/validation';
import type {TourDefinition} from '../../tours/domain/types';
import {validateTourExperiences} from '../../tours/infrastructure/references';
import type { ContentRepository, ContentInput, ContentDocument } from '../application/service';
import {validateCityPlaceIds} from '../../destinations/infrastructure/geography';
import {syncPublishedPlaceLinks,clearPublishedPlaceLinks} from '../../destinations/infrastructure/publication-links';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';
function document(row:import('@prisma/client').Content):ContentDocument{
 return {id:row.id,kind:row.kind as ContentInput['kind'],slug:row.slug,locale:'fa',title:row.title,body:row.body,state:row.state,version:row.version,publishedAt:row.publishedAt??undefined,...(row.mediaId?{mediaId:row.mediaId}:{}),...(row.tourDraft?{tourDraft:parseTourDraft(row.tourDraft)}:{})};
}
export class PrismaContentRepository implements ContentRepository {
  constructor(private database: PrismaClient) {}
  async create(actorId: string, input: ContentInput): Promise<ContentDocument> {
    return this.database.$transaction(async tx => {
      const tourDraft=input.kind==='tours'?parseTourDraft(input.tourDraft):undefined;
      if(tourDraft)await validateCityPlaceIds(tx,tourDraft.destinationPlaceIds??[]);
      const content = await tx.content.create({ data: { ...input, ...(tourDraft?{tourDraft:tourDraft as unknown as Prisma.InputJsonValue}:{}), createdById: actorId } });
      await tx.contentRevision.create({ data: { contentId: content.id, version: 1, title: input.title, body: input.body, state: 'Draft', authorId: actorId,tourDefinition:content.tourDraft??Prisma.DbNull } });
      await tx.auditEvent.create({ data: { actorId, action: 'content.created', resourceId: content.id } });
      return document(content);
    });
  }
  async get(id: string): Promise<ContentDocument> { return document(await this.database.content.findUniqueOrThrow({ where: { id } })); }
  async mutate(actorId: string, id: string, expectedVersion: number, values: { title?: string; body?: string; state: string;tourDraft?:TourDefinition }): Promise<ContentDocument> {
    return this.database.$transaction(async tx => {
      const current=await tx.content.findUniqueOrThrow({where:{id}});
      if(current.version!==expectedVersion)throw new Error('CONFLICT');
      if(values.tourDraft&&current.kind!=='tours')throw new Error('INVALID_TOUR');
      const definition=values.tourDraft?parseTourDraft(values.tourDraft):current.tourDraft;
      if(current.kind==='tours'&&definition&&(values.tourDraft||values.state==='Published'))await validateCityPlaceIds(tx,parseTourDraft(definition).destinationPlaceIds??[]);
      if(values.state==='Published'&&current.kind==='tours'&&definition!==null){
        const tour=parseTourPublication(definition);await validateTourExperiences(tx,tour.experienceIds);
      }
      const {tourDraft,...editorial}=values;
      const result = await tx.content.updateMany({ where: { id, version: expectedVersion }, data: { ...editorial,...(tourDraft?{tourDraft:definition as Prisma.InputJsonValue}:{}), version: { increment: 1 } } });
      if (!result.count) throw new Error('CONFLICT');
      const content = await tx.content.findUniqueOrThrow({ where: { id } });
      await tx.contentRevision.create({ data: { contentId: id, version: content.version, title: content.title, body: content.body, state: content.state, authorId: actorId,tourDefinition:content.tourDraft??Prisma.DbNull } });
      if (values.state === 'Published') await tx.content.update({ where: { id }, data: { publishedTitle: content.title, publishedBody: content.body, publishedAt: new Date(), publishedRevision: content.version,publishedTour:content.tourDraft??Prisma.DbNull } });
      if (values.state === 'Archived') await tx.content.update({ where: { id }, data: { publishedTitle: null, publishedBody: null, publishedAt: null, publishedRevision: null,publishedTour:Prisma.DbNull } });
      if(values.state==='Published'&&content.kind==='tours')await syncPublishedPlaceLinks(tx,{kind:'tour',id,revisionVersion:content.version},content.tourDraft?parseTourDraft(content.tourDraft).destinationPlaceIds??[]:[]);
      if(values.state==='Archived'&&content.kind==='tours')await clearPublishedPlaceLinks(tx,'tour',id);
      await tx.auditEvent.create({ data: { actorId, action: `content.${values.title ? 'revised' : values.state}`, resourceId: id, metadata: { version: content.version } } });
      await syncPublicSearchSource(tx,'content',id);
      if(content.kind==='page'&&content.slug==='contact')await bumpPublicReadVersion(tx,'contact:fa');
      return document(await tx.content.findUniqueOrThrow({where:{id}}));
    });
  }
  async published(locale: string): Promise<ContentDocument[]> {
    if (locale !== 'fa') return [];
    const rows = await this.database.content.findMany({ where: { locale, publishedTitle: { not: null } }, orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }], include: { revisions: { where: { state: 'Published' }, orderBy: { version: 'asc' }, take: 1, select: { createdAt: true, version: true } } } });
    const visible=await visibleSupplyIds(this.database,'TOUR',rows.filter(r=>r.kind==='tours').map(r=>r.id));
    return rows.flatMap(row => {
      if(row.kind==='tours'&&!visible.has(row.id))return [];
      if(!row.publishedAt||row.publishedBody===null||row.publishedRevision===null)return [];
      const parsed=row.kind==='tours'&&row.publishedTour!==null?tourPublicationSchema.safeParse(row.publishedTour):null;
      if(parsed&&!parsed.success)return [];
      return [{ id: row.id, kind: row.kind, locale: row.locale, slug: row.slug, title: row.publishedTitle!, body: row.publishedBody, state: 'Published', version: row.publishedRevision, publishedAt: row.publishedAt, ...(row.kind === 'news' && row.revisions?.[0] ? { firstPublishedAt: row.revisions[0].version === row.publishedRevision ? row.publishedAt : row.revisions[0].createdAt } : {}),...(row.kind==='tours'?{tour:parsed?.success?parsed.data:null}:{}) }];
    }) as ContentDocument[];
  }
}
