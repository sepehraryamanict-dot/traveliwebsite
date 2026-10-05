import { describe, expect, it } from 'vitest';
import { structuredData } from './structured-data';
describe('published structured data', () => {
  it('emits news and offer types with canonical Persian URLs', () => {
    const news = JSON.parse(structuredData({ kind: 'news', slug: 'story', title: 'خبر سفر', body: 'متن' }, 'https://traveli.test'));
    expect(news['@type']).toBe('NewsArticle'); expect(news.url).toBe('https://traveli.test/fa/news/story');
    expect(JSON.parse(structuredData({ kind: 'tours', slug: 'trip', title: 'سفر', body: 'متن' }, 'https://traveli.test'))['@type']).toBe('TouristTrip');
  });
  it('cannot close the JSON-LD script with editorial text', () => {
    const json = structuredData({ kind: 'news', slug: 'story', title: '</script><script>alert(1)</script>', body: 'متن' }, 'https://traveli.test');
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json).headline).toBe('</script><script>alert(1)</script>');
  });
});
