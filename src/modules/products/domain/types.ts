import type { ContentState } from '../../content/domain/workflow';
export type Storefront = 'JEWELI' | 'TRAVEL_SHOP';
export type Specification = { key: string; value: string };
export type ProductEditInput = { categoryId: string; slug: string; title: string; body: string; specifications: Specification[]; currency: string; priceMinor?: string; mediaId?: string; brand?: string; warranty?: string };
export type ProductInput = ProductEditInput & { storefront: Storefront; sku: string };
export type ProductDefinition = ProductInput & { categorySlug: string; categoryName: string; seedOnly: boolean };
export type ProductDocument = ProductDefinition & { id: string; state: ContentState; version: number; publishedAt: Date | null };
export type PublicProduct = ProductDefinition & { id: string; publishedAt: Date; mediaUrl?: string };
export type CatalogQuery = { category?: string; invalid: boolean };
