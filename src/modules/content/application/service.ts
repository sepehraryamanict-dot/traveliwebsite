import { z } from 'zod';
import { transition, type ContentState } from '../domain/workflow';
import { pageSlugs } from '../domain/pages';
import {tourDraftSchema,type parseTourDraft} from '../../tours/domain/validation';
import type {TourDefinition} from '../../tours/domain/types';
export type Actor = { id: string; roles: string[] };
const editorialFields = { title: z.string().trim().min(1).max(180), body: z.string().trim().min(1).max(50000), locale: z.literal('fa'), mediaId: z.string().min(1).optional() };
const editorialSlug = z.string().regex(/^[a-z0-9-]+$/).max(120);
export const contentInput = z.discriminatedUnion('kind', [
  z.object({ ...editorialFields, slug: editorialSlug, kind: z.literal('news') }),
  z.object({ ...editorialFields, slug: editorialSlug, kind: z.literal('tours'), tourDraft:tourDraftSchema }),
  z.object({ ...editorialFields, slug: z.enum(pageSlugs), kind: z.literal('page') }),
]);
export const contentEditInput = z.object({ title: editorialFields.title, body: editorialFields.body, tourDraft:tourDraftSchema.optional() });
export type ContentInput = z.infer<typeof contentInput>;
export type ContentDocument = Omit<ContentInput,'tourDraft'> & { id: string; state: string; version: number; publishedAt?: Date; firstPublishedAt?: Date; tourDraft?:ReturnType<typeof parseTourDraft>;tour?:TourDefinition|null };
export interface ContentRepository {
  create(actorId: string, input: ContentInput): Promise<ContentDocument>;
  get(id: string): Promise<ContentDocument>;
  mutate(actorId: string, id: string, expectedVersion: number, values: { title?: string; body?: string; state: string; tourDraft?:TourDefinition }): Promise<ContentDocument>;
  published(locale: string): Promise<ContentDocument[]>;
}
export function requireContentAdmin(actor: Actor) {
  if (!actor.roles.includes('Admin') && !actor.roles.includes('Super Admin')) throw new Error('FORBIDDEN');
}
export class ContentManagementService {
  constructor(private repository: ContentRepository, private publicationObserver?: (content: ContentDocument) => Promise<void>) {}
  async create(actor: Actor, input: ContentInput) { requireContentAdmin(actor); return this.repository.create(actor.id, contentInput.parse(input)); }
  async edit(actor: Actor, id: string, expectedVersion: number, values: { title: string; body: string;tourDraft?:TourDefinition }) {
    requireContentAdmin(actor);
    const parsed = contentEditInput.parse(values);
    return this.repository.mutate(actor.id, id, expectedVersion, { ...parsed, state: 'Draft' });
  }
  async move(actor: Actor, id: string, expectedVersion: number, next: ContentState) {
    requireContentAdmin(actor);
    const current = await this.repository.get(id);
    if (current.version !== expectedVersion) throw new Error('CONFLICT');
    const state = next === 'Archived' && current.publishedAt ? 'Archived' : transition(current.state as ContentState, next, actor.roles);
    const result = await this.repository.mutate(actor.id, id, expectedVersion, { state });
    if (next === 'Published' || next === 'Archived') await this.publicationObserver?.(result);
    return result;
  }
  async published(locale: string) { return this.repository.published(locale); }
}
