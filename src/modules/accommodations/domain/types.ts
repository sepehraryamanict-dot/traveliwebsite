import type { ContentState } from '../../content/domain/workflow';
import type { AccommodationDefinition, publicDefinition } from './validation';
export type { AccommodationDefinition, StayQuery } from './validation';
export type AccommodationActor = { id: string; roles: string[] };
export type AccommodationDocument = AccommodationDefinition & { id: string; state: ContentState; version: number; publishedAt: Date | null; publishedSlug: string | null };
export type PublishedAccommodation = ReturnType<typeof publicDefinition> & { id: string; publishedAt: Date; links: { title: string; href: string }[] };
export const stayTypeLabels = { HOTEL: 'هتل', BOUTIQUE_HOTEL: 'بوتیک‌هتل', ECO_LODGE: 'بوم‌گردی', VILLA: 'ویلا', CAMP: 'کمپ' } as const;
export const amenityLabels = { WIFI: 'اینترنت', PARKING: 'پارکینگ', BREAKFAST: 'صبحانه', POOL: 'استخر', RESTAURANT: 'رستوران', AIR_CONDITIONING: 'تهویه مطبوع', KITCHEN: 'آشپزخانه', ACCESSIBLE: 'امکانات دسترس‌پذیری' } as const;
