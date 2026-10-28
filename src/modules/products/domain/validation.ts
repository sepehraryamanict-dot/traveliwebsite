import { z } from 'zod';
import {cityPlaceIds} from '../../destinations/domain/validation';
import type { ProductInput, ProductEditInput, CatalogQuery, Storefront } from './types';
const slug = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const money = z.string().max(19).regex(/^(0|[1-9]\d*)$/).refine(value => /^(0|[1-9]\d*)$/.test(value) && BigInt(value) <= 9223372036854775807n, 'Price exceeds PostgreSQL bigint range');
const specifications = z.array(z.object({ key: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(500) }).strict()).max(20).refine(items => new Set(items.map(item => item.key)).size === items.length, 'Specification keys must be unique');
const souvenir = z.object({
  destinationPlaceIds:cityPlaceIds,
  destinationSlug: slug,
  destinationName: z.string().trim().min(1).max(180),
  maker: z.string().trim().min(1).max(180),
  originStory: z.string().trim().min(1).max(2000),
  productionMethod: z.string().trim().min(1).max(1000),
  kind: z.enum(['HANDCRAFT', 'REGIONAL_GIFT', 'FOOD', 'LOCAL_ART', 'CULTURAL', 'LIMITED_COLLECTION', 'MEMORABILIA']),
  authenticityStatus: z.enum(['UNVERIFIED', 'VERIFIED']),
  authenticityEvidence: z.string().trim().min(1).max(2000).optional(),
  food: z.object({ ingredients: z.string().trim().min(1).max(2000).optional(), allergens: z.string().trim().min(1).max(1000).optional(), netWeight: z.string().trim().min(1).max(120).optional(), bestBeforeOrShelfLife: z.string().trim().min(1).max(300).optional() }).strict().optional(),
}).strict().superRefine((value, context) => {
  if (value.authenticityStatus === 'VERIFIED' && !value.authenticityEvidence) context.addIssue({ code: 'custom', path: ['authenticityEvidence'], message: 'Verified provenance needs evidence' });
  if (value.kind !== 'FOOD' && value.food) context.addIssue({ code: 'custom', path: ['food'], message: 'Food labeling applies only to food' });
});
const editable = z.object({
  categoryId: z.string().min(1).max(120), slug, title: z.string().trim().min(1).max(180), body: z.string().trim().min(1).max(50000), specifications,
  priceMinor: money.optional(), currency: z.string().regex(/^[A-Z]{3}$/).optional(), mediaId: z.string().min(1).max(120).optional(),
  brand: z.string().trim().min(1).max(180).optional(), warranty: z.string().trim().min(1).max(2000).optional(),
  souvenir: souvenir.optional(),
}).strict();
function withCurrency<T extends { currency?: string }>(schema: z.ZodType<T>, input: unknown, currency: string): T & { currency: string } {
  const configured = z.string().regex(/^[A-Z]{3}$/).parse(currency);
  const value = schema.parse(input);
  if (value.currency !== undefined && value.currency !== configured) throw new z.ZodError([{ code: 'custom', path: ['currency'], message: 'Currency differs from settlement configuration' }]);
  return { ...value, currency: configured };
}
export function parseProductInput(input: unknown, currency: string): ProductInput {
  const value = withCurrency(editable.extend({ storefront: z.enum(['JEWELI', 'TRAVEL_SHOP', 'SOUVENIR_SHOP']), sku: z.string().trim().min(1).max(80) }), input, currency);
  validateSouvenir(value.storefront, value.souvenir);
  validatePublicSlug(value.storefront,value.slug);
  return value;
}
function validatePublicSlug(storefront:Storefront,value:string) { if(storefront==='JEWELI'&&value==='collections')throw new z.ZodError([{code:'custom',path:['slug'],message:'This URL is reserved for Collections'}]); }
function validateSouvenir(storefront: Storefront, value: z.infer<typeof souvenir> | undefined) {
  if ((storefront === 'SOUVENIR_SHOP') !== !!value) throw new z.ZodError([{ code: 'custom', path: ['souvenir'], message: 'Souvenir provenance must match its storefront' }]);
}
export function parseProductEditInput(input: unknown, currency: string, storefront: Storefront = 'JEWELI'): ProductEditInput {
  const value = withCurrency(editable, input, currency);
  validateSouvenir(storefront, value.souvenir);
  validatePublicSlug(storefront,value.slug);
  return value;
}
export function parseCatalogQuery(input: Record<string, string | string[] | undefined>): CatalogQuery {
  if (input.category === undefined) return { invalid: false };
  const parsed = slug.safeParse(input.category);
  return parsed.success ? { category: parsed.data, invalid: false } : { invalid: true };
}
export function parseAdminProductQuery(input: Record<string, string | string[] | undefined>): { invalid: boolean; storefront?: Storefront; categoryId?: string } {
  const parsed = z.object({ storefront: z.enum(['JEWELI', 'TRAVEL_SHOP', 'SOUVENIR_SHOP']).optional(), categoryId: z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/).optional() }).safeParse({ storefront: input.storefront === '' ? undefined : input.storefront, categoryId: input.categoryId === '' ? undefined : input.categoryId });
  return parsed.success ? { invalid: false, ...(parsed.data.storefront ? { storefront: parsed.data.storefront } : {}), ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}) } : { invalid: true };
}
