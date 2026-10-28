import { z } from 'zod';
import {readCityForm} from '../../destinations/application/city-form';
import { parseProductInput, parseProductEditInput } from '../domain/validation';
import type { ContentState } from '../../content/domain/workflow';
import type { Storefront } from '../domain/types';
export type ProductFormState = { status: 'idle' | 'error'; code?: 'VALIDATION' | 'CONFLICT' | 'FORBIDDEN'; fieldErrors?: Record<string, string[]>; values?: Record<string, string> };
const editable = ['categoryId', 'slug', 'title', 'body', 'priceMinor', 'mediaId', 'brand', 'warranty'] as const;
const optional = new Set(['priceMinor', 'mediaId', 'brand', 'warranty']);
const provenanceFields = ['destinationSlug', 'destinationName', 'maker', 'originStory', 'productionMethod', 'souvenirKind', 'authenticityStatus', 'authenticityEvidence', 'ingredients', 'allergens', 'netWeight', 'bestBeforeOrShelfLife'] as const;
function values(data: FormData) { return Object.fromEntries([...editable, ...provenanceFields, 'destinationPlaceIds','specifications', 'storefront', 'sku'].flatMap(key => { const value = data.get(key); return typeof value === 'string' ? [[key, value]] : []; })); }
export function readProductForm(data: FormData, currency: string, mode: 'create' | 'edit', trustedStorefront?: Storefront) {
  let specifications: unknown;
  try { specifications = JSON.parse(String(data.get('specifications') ?? '') || '[]'); }
  catch { throw new z.ZodError([{ code: 'custom', path: ['specifications'], message: 'مشخصات محصول باید یک فهرست معتبر باشد.' }]); }
  const storefront = mode === 'create' ? data.get('storefront') : trustedStorefront ?? 'JEWELI';
  const text = (key: string) => String(data.get(key) ?? '');
  const food = Object.fromEntries(['ingredients', 'allergens', 'netWeight', 'bestBeforeOrShelfLife'].flatMap(key => text(key).trim() ? [[key, text(key)]] : []));
  const souvenir = storefront === 'SOUVENIR_SHOP' ? { destinationSlug: text('destinationSlug'), destinationName: text('destinationName'), maker: text('maker'), originStory: text('originStory'), productionMethod: text('productionMethod'), kind: text('souvenirKind'), authenticityStatus: text('authenticityStatus'), ...(text('authenticityEvidence').trim() ? { authenticityEvidence: text('authenticityEvidence') } : {}), ...(text('souvenirKind') === 'FOOD' ? { food } : {}) } : undefined;
  const input = { ...Object.fromEntries(editable.flatMap(key => { const value = data.get(key); return optional.has(key) && (value === '' || value === null) ? [] : [[key, value]]; })), specifications, currency, ...(souvenir ? { souvenir:{...souvenir,destinationPlaceIds:readCityForm(data)} } : {}) };
  return mode === 'create' ? parseProductInput({ ...input, sku: data.get('sku'), storefront }, currency) : parseProductEditInput(input, currency, trustedStorefront);
}
export function productFormError(error: unknown, data: FormData): ProductFormState {
  const preserved = values(data);
  if (error instanceof z.ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of error.issues) { const leaf = String(issue.path.at(-1) ?? 'form'); const field = issue.path[0] === 'souvenir' ? leaf === 'kind' ? 'souvenirKind' : leaf === 'souvenir' ? 'form' : leaf : String(issue.path[0] ?? 'form'); fields[field] = ['این مقدار معتبر نیست؛ قالب و محدودیت‌های فیلد را بررسی کنید.']; }
    return { status: 'error', code: 'VALIDATION', fieldErrors: fields, values: preserved };
  }
  const message = error instanceof Error ? error.message : '';
  const code = message === 'CONFLICT' ? 'CONFLICT' : ['FORBIDDEN', 'AUTH_REQUIRED'].includes(message) ? 'FORBIDDEN' : 'VALIDATION';
  const field = message === 'INVALID_CATEGORY' ? 'categoryId' : message === 'INVALID_MEDIA' ? 'mediaId' : 'form';
  const text = message === 'INCOMPLETE_FOOD_INFORMATION' ? 'پیش از انتشار خوراکی، مواد تشکیل‌دهنده، حساسیت‌زاها، وزن خالص و تاریخ مصرف یا ماندگاری را تکمیل کنید.' : message === 'MISSING_SOUVENIR_PROVENANCE' ? 'پیش از انتشار، اطلاعات مبدأ و سازندهٔ سوغات را تکمیل کنید.' : message === 'DUPLICATE_PRODUCT' ? 'شناسه کالا یا URL تکراری است.' : message === 'INVALID_TRANSITION' ? 'این تغییر وضعیت مجاز نیست.' : 'عملیات انجام نشد؛ اطلاعات را بررسی کنید و دوباره تلاش کنید.';
  return { status: 'error', code, fieldErrors: { [field]: [text] }, values: preserved };
}
export const productStateLabels: Record<ContentState, string> = { Draft: 'پیش‌نویس', 'Internal Review': 'در حال بررسی', Approved: 'تأییدشده', Published: 'منتشرشده', Archived: 'بایگانی‌شده' };
