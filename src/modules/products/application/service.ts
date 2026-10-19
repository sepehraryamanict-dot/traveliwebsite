import { z } from 'zod';
import { transition, states, type ContentState } from '../../content/domain/workflow';
import type { ProductRepository, ProductActor } from './repository';
import { parseProductInput, parseProductEditInput } from '../domain/validation';
import { storefrontPaths, type Storefront } from '../domain/types';
function admin(actor: ProductActor) { if (!actor.roles.some(role => role === 'Admin' || role === 'Super Admin')) throw new Error('FORBIDDEN'); }
const versionInput = z.number().int().positive();
export class ProductManagementService {
  constructor(private repository: ProductRepository, private currency: string, private observer?: (paths: string[]) => Promise<void>) {}
  async create(actor: ProductActor, input: unknown) { admin(actor); return this.repository.create(actor.id, parseProductInput(input, this.currency)); }
  async get(actor: ProductActor, id: string) { admin(actor); return this.repository.get(id); }
  async list(actor: ProductActor, storefront?: Storefront) { admin(actor); return this.repository.list(storefront); }
  async edit(actor: ProductActor, id: string, expectedVersion: number, input: unknown) {
    admin(actor);
    const current = await this.repository.get(id);
    if (current.version !== expectedVersion) throw new Error('CONFLICT');
    return this.repository.mutate(actor.id, id, versionInput.parse(expectedVersion), { kind: 'edit', input: parseProductEditInput(input, this.currency, current.storefront) });
  }
  async move(actor: ProductActor, id: string, expectedVersion: number, next: ContentState) {
    admin(actor); versionInput.parse(expectedVersion); z.enum(states).parse(next);
    const current = await this.repository.get(id);
    if (current.version !== expectedVersion) throw new Error('CONFLICT');
    if (!(next === 'Archived' && current.publishedAt)) transition(current.state, next, actor.roles);
    const result = await this.repository.mutate(actor.id, id, expectedVersion, { kind: 'move', next });
    if (next === 'Published' || next === 'Archived') {
      const base = storefrontPaths[result.storefront];
      const paths = [base, '/sitemap.xml', `/api/catalog/${id}/media`, ...(current.publishedSlug ? [`${base}/${current.publishedSlug}`] : []), ...(result.publishedSlug ? [`${base}/${result.publishedSlug}`] : [])];
      await this.observer?.([...new Set(paths)]);
    }
    return result;
  }
}
