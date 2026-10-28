import { describe, expect, it } from 'vitest';
import { parseAccommodation, parseStayQuery, publicDefinition, validatePublication } from './validation';
const draft = { title: 'خانهٔ سفر', slug: 'travel-home', type: 'ECO_LODGE' };
const complete = { ...draft, introduction: 'اقامتگاهی در مقصد برای آشنایی مسافران.', destinationName: 'کاشان', destinationSlug: 'kashan', sourceDescription: 'اطلاعات ارائه‌شده توسط میزبان', checkedDate: '2026-01-01' };
describe('accommodation validation', () => {
  it('allows an incomplete draft but not publication without sourced facts', () => {
    expect(parseAccommodation(draft).title).toBe('خانهٔ سفر');
    expect(() => validatePublication(parseAccommodation(draft))).toThrow();
    expect(() => validatePublication(parseAccommodation(complete))).not.toThrow();
  });
  it.each([{ title: 'bad\u0000text' }, { type: 'PALACE' }, { amenities: ['FAKE'] }, { latitude: 35 }, { latitude: 91, longitude: 50 }, { price: 200 }, { checkedDate: '2026-02-30' }, { checkedDate: '2999-01-01' }])('rejects invalid supplied facts %j', extra => {
    expect(() => parseAccommodation({ ...complete, ...extra })).toThrow();
  });
  it('requires official grading evidence and media publication rights', () => {
    expect(() => parseAccommodation({ ...complete, officialGrade: { stars: 5 } })).toThrow();
    const media = { mediaId: 'asset-one', alt: 'نمای اقامتگاه', sourceKind: 'SUPPLIER', attribution: 'میزبان' };
    expect(() => validatePublication(parseAccommodation({ ...complete, media: [media] }))).toThrow();
    expect(() => validatePublication(parseAccommodation({ ...complete, media: [{ ...media, rightsEvidence: 'اجازه کتبی مالک' }] }))).not.toThrow();
  });
  it('omits private verification evidence from public output', () => {
    const value = publicDefinition(parseAccommodation({ ...complete, sourceEvidence: 'PRIVATE SOURCE', officialGrade: { stars: 3, source: 'مرجع رسمی', checkedDate: '2026-01-01', evidence: 'PRIVATE GRADE' }, media: [{ mediaId: 'a', alt: 'نما', sourceKind: 'TRAVELI', attribution: 'تراولی', rightsEvidence: 'PRIVATE RIGHTS' }] }));
    expect(JSON.stringify(value)).not.toContain('PRIVATE');
    expect(value.officialGrade?.source).toBe('مرجع رسمی');
  });
});
describe('bounded URL filters', () => {
  it.each([{ q: '\u0000' }, { type: ['HOTEL', 'VILLA'] }, { destination: 'invalid/slug' }, { minCapacity: '-2' }, { minCapacity: '1.5' }, { page: '10001' }, { q: 'x'.repeat(201) }, { sort: 'rating' }, { amenity: 'FAKE' }])('rejects malformed query %j', query => {
    expect(parseStayQuery(query).invalid).toBe(true);
  });
  it.each(['HOTEL', 'BOUTIQUE_HOTEL', 'ECO_LODGE', 'VILLA', 'CAMP'])('accepts type %s with Unicode search', type => {
    expect(parseStayQuery({ type, q: 'کاشان', minCapacity: '4', amenity: ['WIFI', 'WIFI', 'PARKING'], page: '2', sort: 'name' })).toEqual({ invalid: false, type, q: 'کاشان', minCapacity: 4, amenities: ['WIFI', 'PARKING'], page: 2, sort: 'name' });
  });
});
