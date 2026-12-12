import { z } from 'zod';
import type { ContentDocument } from '../application/service';

export const newsPath = '/fa/news';
export const newsCategories = ['حمل‌ونقل', 'مقصدها', 'رویدادها', 'اقامت', 'قوانین و اطلاعیه‌ها'] as const;
const marker = 'TRAVELI_NEWS_V1\n';
const short = z.string().trim().max(240).default('');
const webUrl = z.string().trim().max(1500).refine(value => {
  if (!value) return true;
  try { return ['https:', 'http:'].includes(new URL(value).protocol); }
  catch { return false; }
}).default('');
const newsSchema = z.object({
  body: z.string().trim().min(1).max(44000),
  summary: z.string().trim().max(400).default(''),
  category: z.union([z.enum(newsCategories), z.literal('')]).default(''),
  destination: short,
  source: short,
  sourceUrl: webUrl,
  image: webUrl,
  alt: short,
  credit: short,
  focusX: z.coerce.number().min(0).max(100).default(50),
  focusY: z.coerce.number().min(0).max(100).default(50),
  placement: z.enum(['standard', 'lead', 'selected']).default('standard'),
  impact: z.string().trim().max(600).default(''),
  relatedTitle: short,
  relatedPath: z.string().trim().max(300).refine(value => !value || /^\/fa\/(destinations|journeys|experiences)\/[\p{L}\p{N}-]+$/u.test(value), 'نشانی باید به یک مقصد، روایت یا تجربه در تراولی اشاره کند.').default(''),
  expires: z.union([z.iso.date(), z.literal('')]).default(''),
}).superRefine((item, ctx) => {
  if (item.sourceUrl && !item.source) ctx.addIssue({ code:'custom', path:['source'], message:'نام منبع را وارد کنید.' });
  if (item.image && !item.alt) ctx.addIssue({ code:'custom', path:['alt'], message:'توضیح تصویر را وارد کنید.' });
  if (Boolean(item.relatedTitle) !== Boolean(item.relatedPath)) ctx.addIssue({ code: 'custom', path: ['relatedPath'], message: 'عنوان و نشانی محتوای مرتبط را با هم وارد کنید.' });
  if (item.expires && (!item.sourceUrl || !item.impact)) ctx.addIssue({ code:'custom', path:['expires'], message:'اطلاعیه زمان‌دار به لینک منبع و توضیح اثر بر سفر نیاز دارد.' });
});

export function parseTravelNews(body: string) {
  if (body.startsWith(marker)) {
    try {
      const parsed = newsSchema.safeParse(JSON.parse(body.slice(marker.length)));
      if (parsed.success) return parsed.data;
    } catch { /* Existing plain-text content remains readable. */ }
  }
  return { ...newsSchema.parse({ body: '…' }), body };
}

export function encodeTravelNews(form: FormData) {
  const fields = Object.fromEntries(Object.keys(newsSchema.shape).map(key => [key, form.get(key) ?? undefined]));
  return marker + JSON.stringify(newsSchema.parse(fields));
}

export function newsSearchText(body: string) {
  const item = parseTravelNews(body);
  return [item.summary, item.destination, item.category, item.impact, item.body].filter(Boolean).join(' ');
}

export function normalizeNewsSearch(value: string) {
  return value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200d\s]+/g, ' ').trim().toLowerCase();
}

export function isActiveNotice(expires: string, now: Date) {
  return Boolean(expires) && now <= new Date(expires + 'T23:59:59.999+03:30');
}

export function toTravelNews(item: ContentDocument) {
  return { ...item, ...parseTravelNews(item.body) };
}
export type TravelNews = ReturnType<typeof toTravelNews>;

