import { z } from 'zod';
import {readCityForm} from '../../destinations/application/city-form';
import { parseAccommodation } from '../domain/validation';
export type StayFormState = { status: 'idle' | 'error' | 'saved'; code?: string; message?: string; values?: Record<string, string>; fieldErrors?: Record<string, string[]> };
export const stayTextFields = { title: 'نام اقامتگاه', slug: 'شناسه نشانی (لاتین)', introduction: 'معرفی اقامتگاه', destinationName: 'نام مقصد', destinationSlug: 'شناسه مقصد (لاتین)', sourceDescription: 'منبع اطلاعات', checkedDate: 'تاریخ بررسی اطلاعات (میلادی)', sourceEvidence: 'شواهد منبع ـ فقط مدیریت', country: 'کشور', province: 'استان', city: 'شهر', address: 'نشانی', latitude: 'عرض جغرافیایی', longitude: 'طول جغرافیایی', capacity: 'ظرفیت نفرات', rooms: 'اتاق‌ها و واحدها', checkIn: 'زمان ورود', checkOut: 'زمان خروج', cancellationPolicy: 'سیاست لغو', paymentPolicy: 'شرایط پرداخت', childPolicy: 'شرایط کودکان', petPolicy: 'شرایط حیوانات خانگی', accessibilityPolicy: 'توضیحات دسترس‌پذیری', publicContact: 'اطلاعات تماس مجاز برای انتشار' } as const;
export function readStayForm(data: FormData) {
  const input: Record<string, unknown> = {destinationPlaceIds:readCityForm(data)};
  const scalar = (key: string) => {
    const values = data.getAll(key);
    if (values.length > 1 || values.some(value => typeof value !== 'string')) throw new Error('INVALID_INPUT');
    const value = String(values[0] ?? '').trim(); if (value.length > 60000) throw new Error('INVALID_INPUT'); return value;
  };
  for (const key of Object.keys(stayTextFields)) { const value = scalar(key); if (value) input[key] = ['latitude', 'longitude', 'capacity'].includes(key) ? Number(value) : value; }
  input.type = scalar('type'); input.amenities = data.getAll('amenities');
  for (const key of ['media', 'related']) { const value = scalar(key); try { input[key] = value ? JSON.parse(value) : []; } catch { throw new Error('INVALID_INPUT'); } }
  const grade = { stars: scalar('gradeStars'), source: scalar('gradeSource'), checkedDate: scalar('gradeDate'), evidence: scalar('gradeEvidence') };
  if (Object.values(grade).some(Boolean)) input.officialGrade = { ...grade, stars: Number(grade.stars) };
  return parseAccommodation(input);
}
const messages: Record<string, string> = {
  CONFLICT: 'نسخهٔ جدیدتری ثبت شده؛ متن شما حفظ شده است. پیش از ذخیره، نسخهٔ جدید را بازخوانی کنید.',
  AUTH_REQUIRED: 'برای ادامه دوباره وارد حساب شوید.', FORBIDDEN: 'دسترسی مدیریت لازم است.',
  INVALID_INPUT: 'اطلاعات فرم معتبر نیست؛ فیلدهای مشخص‌شده را بررسی کنید.',
  DUPLICATE_ACCOMMODATION: 'شناسهٔ نشانی تکراری است؛ شناسه‌ای یکتا انتخاب کنید.',
  INVALID_TRANSITION: 'این تغییر وضعیت مجاز نیست؛ وضعیت جدید را بازخوانی کنید.',
  INCOMPLETE_PUBLICATION: 'برای انتشار، معرفی، مقصد، منبع و تاریخ بررسی را تکمیل کنید.',
  INVALID_MEDIA: 'رسانه باید عمومی، موجود و متعلق به بخش اقامتگاه باشد.',
  MISSING_MEDIA_RIGHTS: 'برای هر تصویر، شاهد مجوز انتشار ثبت کنید.',
  INVALID_LINK: 'ارجاع مرتبط موجود یا معتبر نیست.', UNPUBLISHED_LINK: 'محتوای مرتبط هنوز منتشر نشده است.',
  NOT_FOUND: 'اقامتگاه پیدا نشد.', UNKNOWN: 'ذخیره انجام نشد؛ دوباره تلاش کنید.',
};
export function stayFormError(error: unknown, data: FormData): StayFormState {
  const code = error instanceof z.ZodError ? 'INVALID_INPUT' : error instanceof Error && messages[error.message] ? error.message : 'UNKNOWN';
  const values: Record<string, string> = {};
  const allowed = new Set([...Object.keys(stayTextFields), 'destinationPlaceIds','type', 'media', 'related', 'gradeStars', 'gradeSource', 'gradeDate', 'gradeEvidence']);
  for (const [key, value] of data) if (allowed.has(key) && typeof value === 'string') values[key] = value.slice(0, 60000);
  const fieldErrors: Record<string, string[]> = {};
  if (error instanceof z.ZodError) for (const issue of error.issues) { const key = String(issue.path[0] ?? 'form'); (fieldErrors[key] ??= []).push('مقدار واردشده معتبر نیست.'); }
  return { status: 'error', code, message: messages[code], values, fieldErrors };
}
