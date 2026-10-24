import { z } from 'zod';
import {cityPlaceIds} from '../../destinations/domain/validation';
export const stayTypes = ['HOTEL', 'BOUTIQUE_HOTEL', 'ECO_LODGE', 'VILLA', 'CAMP'] as const;
export const amenityCodes = ['WIFI', 'PARKING', 'BREAKFAST', 'POOL', 'RESTAURANT', 'AIR_CONDITIONING', 'KITCHEN', 'ACCESSIBLE'] as const;
const text = (max: number) => z.string().trim().min(1).max(max).refine(value => !value.includes('\u0000'), 'نویسهٔ نامعتبر در متن');
export const staySlug = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value <= new Date().toISOString().slice(0, 10);
}, 'تاریخ معتبر و غیرآینده وارد کنید');
export const accommodationSchema = z.object({
  destinationPlaceIds:cityPlaceIds,
  title: text(180), slug: staySlug, type: z.enum(stayTypes), introduction: text(20000).optional(),
  destinationName: text(180).optional(), destinationSlug: staySlug.optional(),
  sourceDescription: text(1000).optional(), checkedDate: date.optional(), sourceEvidence: text(4000).optional(),
  country: text(100).optional(), province: text(100).optional(), city: text(100).optional(), address: text(1000).optional(),
  latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
  capacity: z.number().int().min(1).max(10000).optional(), rooms: text(3000).optional(),
  amenities: z.array(z.enum(amenityCodes)).max(8).default([]).transform(items => [...new Set(items)]),
  checkIn: text(300).optional(), checkOut: text(300).optional(),
  cancellationPolicy: text(3000).optional(), paymentPolicy: text(3000).optional(), childPolicy: text(2000).optional(), petPolicy: text(2000).optional(), accessibilityPolicy: text(2000).optional(),
  publicContact: text(1000).optional(),
  officialGrade: z.object({ stars: z.number().int().min(1).max(5), source: text(300), checkedDate: date, evidence: text(4000) }).strict().optional(),
  media: z.array(z.object({ mediaId: text(120), alt: text(300), sourceKind: z.enum(['TRAVELI', 'SUPPLIER', 'OTHER']), attribution: text(1000), rightsEvidence: text(4000).optional() }).strict()).max(12).default([]),
  related: z.array(z.object({ kind: z.enum(['JOURNEY', 'EXPERIENCE', 'news', 'tours']), id: text(120) }).strict()).max(12).default([]),
}).strict().superRefine((value, ctx) => {
  if ((value.latitude === undefined) !== (value.longitude === undefined)) ctx.addIssue({ code: 'custom', path: ['latitude'], message: 'طول و عرض جغرافیایی باید با هم ثبت شوند' });
  if (new Set(value.media.map(item => item.mediaId)).size !== value.media.length) ctx.addIssue({ code: 'custom', path: ['media'], message: 'رسانه تکراری است' });
  if (new Set(value.related.map(item => `${item.kind}:${item.id}`)).size !== value.related.length) ctx.addIssue({ code: 'custom', path: ['related'], message: 'ارجاع تکراری است' });
});
export type AccommodationDefinition = z.infer<typeof accommodationSchema>;
export function parseAccommodation(input: unknown): AccommodationDefinition { return accommodationSchema.parse(input); }
export function validatePublication(value: AccommodationDefinition): void {
  for (const key of ['introduction', 'destinationName', 'destinationSlug', 'sourceDescription', 'checkedDate'] as const) {
    if (!value[key]) throw new Error('INCOMPLETE_PUBLICATION');
  }
  if (value.media.some(item => !item.rightsEvidence)) throw new Error('MISSING_MEDIA_RIGHTS');
}
export function publicDefinition(value: AccommodationDefinition) {
  const { sourceEvidence: _evidence, officialGrade, media, related: _related, ...publicFields } = value;
  void _evidence; void _related;
  return { ...publicFields, media: media.map(({ rightsEvidence: _rights, ...item }) => { void _rights; return item; }),
    ...(officialGrade ? { officialGrade: { stars: officialGrade.stars, source: officialGrade.source, checkedDate: officialGrade.checkedDate } } : {}) };
}
export type StayQuery = { invalid: boolean; q?: string; type?: typeof stayTypes[number]; destination?: string; minCapacity?: number; amenities: typeof amenityCodes[number][]; page: number; sort: 'newest' | 'name' };
export function parseStayQuery(input: Record<string, string | string[] | undefined>): StayQuery {
  const integer = (max: number) => z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(max));
  const optional = (value: unknown) => value === '' ? undefined : value;
  const parsed = z.object({ q: text(200).optional(), type: z.enum(stayTypes).optional(), destination: staySlug.optional(), minCapacity: integer(10000).optional(), page: integer(10000).default(1), sort: z.enum(['newest', 'name']).default('newest'), amenities: z.array(z.enum(amenityCodes)).max(16).transform(items => [...new Set(items)]) }).safeParse({
    q: optional(input.q), type: optional(input.type), destination: optional(input.destination), minCapacity: optional(input.minCapacity), page: optional(input.page), sort: optional(input.sort), amenities: input.amenity === undefined || input.amenity === '' ? [] : Array.isArray(input.amenity) ? input.amenity : [input.amenity],
  });
  return parsed.success ? { invalid: false, ...parsed.data } : { invalid: true, amenities: [], page: 1, sort: 'newest' };
}
