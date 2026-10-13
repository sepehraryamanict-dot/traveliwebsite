import { z } from 'zod';
import { parseProductInput, parseProductEditInput } from '../domain/validation';
import type { ContentState } from '../../content/domain/workflow';
export type ProductFormState = { status: 'idle' | 'error'; code?: 'VALIDATION' | 'CONFLICT' | 'FORBIDDEN'; fieldErrors?: Record<string, string[]>; values?: Record<string, string> };
const editable = ['categoryId', 'slug', 'title', 'body', 'priceMinor', 'mediaId', 'brand', 'warranty'] as const;
const optional = new Set(['priceMinor', 'mediaId', 'brand', 'warranty']);
function values(data: FormData) { return Object.fromEntries([...editable, 'specifications', 'storefront', 'sku'].flatMap(key => { const value = data.get(key); return typeof value === 'string' ? [[key, value]] : []; })); }
export function readProductForm(data: FormData, currency: string, mode: 'create' | 'edit') {
  let specifications: unknown;
  try { specifications = JSON.parse(String(data.get('specifications') ?? '') || '[]'); }
  catch { throw new z.ZodError([{ code: 'custom', path: ['specifications'], message: 'مشخصات محصول باید یک فهرست معتبر باشد.' }]); }
  const input = { ...Object.fromEntries(editable.flatMap(key => { const value = data.get(key); return optional.has(key) && (value === '' || value === null) ? [] : [[key, value]]; })), specifications, currency };
  return mode === 'create' ? parseProductInput({ ...input, sku: data.get('sku'), storefront: data.get('storefront') }, currency) : parseProductEditInput(input, currency);
}
export function productFormError(error: unknown, data: FormData): ProductFormState {
  const preserved = values(data);
  if (error instanceof z.ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of error.issues) { const field = String(issue.path[0] ?? 'form'); fields[field] = ['این مقدار معتبر نیست؛ قالب و محدودیت‌های فیلد را بررسی کنید.']; }
    return { status: 'error', code: 'VALIDATION', fieldErrors: fields, values: preserved };
  }
  const message = error instanceof Error ? error.message : '';
  const code = message === 'CONFLICT' ? 'CONFLICT' : ['FORBIDDEN', 'AUTH_REQUIRED'].includes(message) ? 'FORBIDDEN' : 'VALIDATION';
  const field = message === 'INVALID_CATEGORY' ? 'categoryId' : message === 'INVALID_MEDIA' ? 'mediaId' : 'form';
  const text = message === 'DUPLICATE_PRODUCT' ? 'شناسه کالا یا URL تکراری است.' : message === 'INVALID_TRANSITION' ? 'این تغییر وضعیت مجاز نیست.' : 'عملیات انجام نشد؛ اطلاعات را بررسی کنید و دوباره تلاش کنید.';
  return { status: 'error', code, fieldErrors: { [field]: [text] }, values: preserved };
}
export const productStateLabels: Record<ContentState, string> = { Draft: 'پیش‌نویس', 'Internal Review': 'در حال بررسی', Approved: 'تأییدشده', Published: 'منتشرشده', Archived: 'بایگانی‌شده' };
