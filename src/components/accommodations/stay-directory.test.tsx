import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { StayDirectory } from './stay-directory';
import { StayDetail } from './stay-detail';
import { parseStayQuery } from '../../modules/accommodations/domain/validation';
import type { PublishedAccommodation } from '../../modules/accommodations/domain/types';
const item: PublishedAccommodation = { id: 'stay-test', slug: 'sample', title: 'اقامتگاه نمونه آزمون', type: 'ECO_LODGE', introduction: 'متن مستند', destinationName: 'کاشان', destinationSlug: 'kashan', sourceDescription: 'اطلاعات میزبان', checkedDate: '2026-01-01', amenities: ['WIFI'], media: [], links: [], publishedAt: new Date('2026-01-01') };
it('offers real hero actions and honest empty collection without booking or invented rates', () => {
  const html = renderToStaticMarkup(<StayDirectory query={parseStayQuery({})} result={{ items: [], total: 0, page: 1, pageSize: 12 }} />);
  expect(html).toContain('href="#stays-catalog"'); expect(html).toContain('href="#stays-guide"');
  expect(html).toContain('هنوز اقامتگاهی منتشر نشده'); expect(html).toContain('تصویر مفهومی');
  expect(html).not.toContain('رزرو کنید'); expect(html).not.toContain('ریال');
});
it('shows recoverable malformed filters and links cards to published details', () => {
  const invalid = renderToStaticMarkup(<StayDirectory query={parseStayQuery({ type: 'bad' })} result={{ items: [], total: 0, page: 1, pageSize: 12 }} />);
  expect(invalid).toContain('فیلتر نامعتبر'); expect(invalid).toContain('href="/fa/stays"');
  const html = renderToStaticMarkup(<StayDirectory query={parseStayQuery({})} result={{ items: [item], total: 1, page: 1, pageSize: 12 }} />);
  expect(html).toContain('href="/fa/stays/sample"'); expect(html).not.toContain('۵ ستاره');
});
it('does not invent missing grade, policies or listing photographs', () => {
  const html = renderToStaticMarkup(<StayDetail item={item} />);
  expect(html).toContain('اطلاعات میزبان'); expect(html).toContain('ثبت نشده');
  expect(html).not.toContain('hero-stays'); expect(html).not.toContain('امتیاز کاربران');
});
it('distinguishes a sourced official grade from user reviews and renders supplied policies', () => {
  const html = renderToStaticMarkup(<StayDetail item={{ ...item, capacity: 5, cancellationPolicy: 'لغو با هماهنگی میزبان', officialGrade: { stars: 3, source: 'مرجع رسمی آزمون', checkedDate: '2026-01-01' } }} />);
  expect(html).toContain('درجهٔ رسمی'); expect(html).toContain('مرجع رسمی آزمون'); expect(html).toContain('لغو با هماهنگی میزبان');
});
