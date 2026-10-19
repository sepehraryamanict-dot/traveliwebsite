import type { ContentState } from '../../content/domain/workflow';
import type { ProductDocument, ProductInput, ProductEditInput, Storefront } from '../domain/types';
export type ProductActor = { id: string; roles: string[] };
export type ProductChange = { kind: 'edit'; input: ProductEditInput } | { kind: 'move'; next: ContentState };
export interface ProductRepository {
  create(actorId: string, input: ProductInput): Promise<ProductDocument>;
  get(id: string): Promise<ProductDocument>;
  list(storefront?: Storefront): Promise<ProductDocument[]>;
  mutate(actorId: string, id: string, expectedVersion: number, change: ProductChange): Promise<ProductDocument>;
}
