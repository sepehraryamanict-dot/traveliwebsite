import { describe, expect, it } from 'vitest';
import { routePolicy } from './route-policy';
describe('locale SEO policy', () => {
  it('classifies Persian public URLs as canonical indexable server rendered routes', () => {
    expect(routePolicy('/fa', 'https://traveli.test')).toMatchObject({ canonical: 'https://traveli.test/fa', index: true, rendering: 'SSR', schema: 'WebSite' });
  });
  it('excludes coming-soon and account pages from indexation', () => {
    expect(routePolicy('/en/coming-soon', 'https://traveli.test').index).toBe(false);
    expect(routePolicy('/fa/account/privacy', 'https://traveli.test').cache).toBe('no-store');
    expect(routePolicy('/fa/search', 'https://traveli.test').index).toBe(false);
  });
  it('rejects unsupported locale fallback', () => {
    expect(() => routePolicy('/en/news', 'https://traveli.test')).toThrow('NOT_FOUND');
    expect(() => routePolicy('/de', 'https://traveli.test')).toThrow('NOT_FOUND');
  });
});
