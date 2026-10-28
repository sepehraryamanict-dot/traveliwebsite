import { Prisma, type PrismaClient, type Accommodation } from '@prisma/client';
import { transition, type ContentState } from '../../content/domain/workflow';
import { parseAccommodation, validatePublication } from '../domain/validation';
import type { AccommodationDefinition, AccommodationDocument } from '../domain/types';
import type { AccommodationChange, AccommodationRepository } from '../application/repository';
import { accommodationMediaProvider, type AccommodationMediaProvider } from '../media';
import { validateReferences } from './references';
import {validateCityPlaceIds} from '../../destinations/infrastructure/geography';
import {syncPublishedPlaceLinks,clearPublishedPlaceLinks} from '../../destinations/infrastructure/publication-links';
function document(row: Accommodation): AccommodationDocument { return { ...parseAccommodation(row.definition), id: row.id, state: row.state as ContentState, version: row.version, publishedAt: row.publishedAt, publishedSlug: row.publishedSlug }; }
function json(value: AccommodationDefinition) { return value as unknown as Prisma.InputJsonValue; }
function mapped(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) { if (error.code === 'P2002') throw new Error('DUPLICATE_ACCOMMODATION'); if (error.code === 'P2025') throw new Error('NOT_FOUND'); }
  throw error;
}
export class PrismaAccommodationRepository implements AccommodationRepository {
  constructor(private database: PrismaClient, private media: AccommodationMediaProvider = accommodationMediaProvider) {}
  async get(id: string) { try { return document(await this.database.accommodation.findUniqueOrThrow({ where: { id } })); } catch (error) { return mapped(error); } }
  async list() { return (await this.database.accommodation.findMany({ orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }] })).map(document); }
  async create(actorId: string, input: AccommodationDefinition) {
    const value = parseAccommodation(input);
    try { return await this.database.$transaction(async tx => {
      await validateReferences(tx, value, false, this.media);
      await validateCityPlaceIds(tx,value.destinationPlaceIds??[]);
      const row = await tx.accommodation.create({ data: { slug: value.slug, definition: json(value), createdById: actorId } });
      await tx.accommodationRevision.create({ data: { accommodationId: row.id, version: 1, state: 'Draft', definition: json(value), authorId: actorId } });
      await tx.auditEvent.create({ data: { actorId, action: 'accommodation.created', resourceId: row.id, metadata: { version: 1 } } });
      return document(row);
    }); } catch (error) { return mapped(error); }
  }
  async mutate(actorId: string, id: string, expectedVersion: number, change: AccommodationChange) {
    try { return await this.database.$transaction(async tx => {
      const current = await tx.accommodation.findUniqueOrThrow({ where: { id } });
      if (current.version !== expectedVersion) throw new Error('CONFLICT');
      const value = parseAccommodation(change.kind === 'edit' ? change.input : current.definition);
      const next = change.kind === 'edit' ? 'Draft' : change.next === 'Archived' && current.publishedAt ? 'Archived' : transition(current.state as ContentState, change.next, ['Admin']);
      if (next === 'Published') validatePublication(value);
      if (change.kind === 'edit' || next === 'Published') {
        await validateCityPlaceIds(tx,value.destinationPlaceIds??[]);
        await validateReferences(tx, value, next === 'Published', this.media);
      }
      const changed = await tx.accommodation.updateMany({ where: { id, version: expectedVersion }, data: { slug: value.slug, definition: json(value), state: next, version: { increment: 1 } } });
      if (changed.count !== 1) throw new Error('CONFLICT');
      const version = expectedVersion + 1;
      const revision = await tx.accommodationRevision.create({ data: { accommodationId: id, version, state: next, definition: json(value), authorId: actorId } });
      if (next === 'Published') await tx.accommodation.update({ where: { id }, data: { publishedRevisionId: revision.id, publishedSlug: value.slug, publishedAt: new Date(), publishedTitle: value.title, publishedIntroduction: value.introduction, publishedType: value.type, publishedDestinationSlug: value.destinationSlug, publishedDestinationName: value.destinationName, publishedCapacity: value.capacity ?? null, publishedAmenities: value.amenities } });
      if (next === 'Archived') await tx.accommodation.update({ where: { id }, data: { publishedRevisionId: null, publishedSlug: null, publishedAt: null, publishedTitle: null, publishedIntroduction: null, publishedType: null, publishedDestinationSlug: null, publishedDestinationName: null, publishedCapacity: null, publishedAmenities: [] } });
      if(next==='Published')await syncPublishedPlaceLinks(tx,{kind:'stay',id,revisionId:revision.id},value.destinationPlaceIds??[]);
      if(next==='Archived')await clearPublishedPlaceLinks(tx,'stay',id);
      await tx.auditEvent.create({ data: { actorId, action: `accommodation.${change.kind === 'edit' ? 'revised' : next}`, resourceId: id, metadata: { version } } });
      return document(await tx.accommodation.findUniqueOrThrow({ where: { id } }));
    }); } catch (error) { return mapped(error); }
  }
}
