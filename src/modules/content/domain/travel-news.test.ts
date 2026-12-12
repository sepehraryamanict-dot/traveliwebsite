import { describe, expect, it } from 'vitest';
import { encodeTravelNews, isActiveNotice, newsSearchText, normalizeNewsSearch, parseTravelNews } from './travel-news';

describe('travel news editorial content', () => {
  it('round trips editorial fields in the versioned body and reads older posts', () => {
    const form = new FormData();
    for (const [name, value] of Object.entries({
      body: 'متن خبر', destination: 'کاشان', category: 'مقصدها', summary: 'خلاصه خبر',
      placement: 'lead', focusX: '23', focusY: '91', image: 'https://example.test/photo.webp',
      alt: 'نمای شهر',
    })) form.set(name, value);
    const body = encodeTravelNews(form);
    expect(parseTravelNews(body)).toMatchObject({ body: 'متن خبر', placement: 'lead', focusX: 23, focusY: 91 });
    expect(newsSearchText(body)).toContain('کاشان');
    expect(parseTravelNews('متن قدیمی')).toMatchObject({ body: 'متن قدیمی', placement: 'standard' });
  });

  it('requires a source and travel impact for a time-limited notice', () => {
    const form = new FormData();
    form.set('body', 'متن خبر');
    form.set('expires', '2026-12-09');
    expect(() => encodeTravelNews(form)).toThrow();
    form.set('source', 'اطلاعیه رسمی');
    form.set('sourceUrl', 'https://example.test/notice');
    form.set('impact', 'زمان حرکت تغییر می‌کند.');
    expect(parseTravelNews(encodeTravelNews(form)).expires).toBe('2026-12-09');
    expect(isActiveNotice('2026-12-09', new Date('2026-12-09T20:29:59.999Z'))).toBe(true);
    expect(isActiveNotice('2026-12-09', new Date('2026-12-09T20:30:00.000Z'))).toBe(false);
  });

  it('normalizes Persian and Arabic spelling variants', () => {
    expect(normalizeNewsSearch('  كاشان‌گردي  ')).toBe(normalizeNewsSearch('کاشان گردی'));
  });
});

