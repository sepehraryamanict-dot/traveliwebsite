import { z } from 'zod';
import { states, type ContentState } from '../../content/domain/workflow';
import type { AccommodationActor } from '../domain/types';
import { parseAccommodation } from '../domain/validation';
import type { AccommodationRepository } from './repository';
function admin(actor: AccommodationActor) { if (!actor.roles.some(role => ['Admin', 'Super Admin'].includes(role))) throw new Error('FORBIDDEN'); }
export class AccommodationService {
  constructor(private repository: AccommodationRepository, private observer?: (paths: string[]) => Promise<void>) {}
  async create(actor: AccommodationActor, input: unknown) { admin(actor); return this.repository.create(actor.id, parseAccommodation(input)); }
  async get(actor: AccommodationActor, id: string) { admin(actor); return this.repository.get(id); }
  async list(actor: AccommodationActor) { admin(actor); return this.repository.list(); }
  async edit(actor: AccommodationActor, id: string, version: number, input: unknown) {
    admin(actor); z.number().int().positive().parse(version);
    return this.repository.mutate(actor.id, id, version, { kind: 'edit', input: parseAccommodation(input) });
  }
  async move(actor: AccommodationActor, id: string, version: number, next: ContentState) {
    admin(actor); z.number().int().positive().parse(version); z.enum(states).parse(next);
    const current = await this.repository.get(id);
    const result = await this.repository.mutate(actor.id, id, version, { kind: 'move', next });
    if (next === 'Published' || next === 'Archived') await this.observer?.([...new Set(['/fa/stays', '/sitemap.xml', `/api/stays/${id}/media`, ...[current.publishedSlug, result.publishedSlug].flatMap(slug => slug ? [`/fa/stays/${slug}`] : [])])]);
    return result;
  }
}
