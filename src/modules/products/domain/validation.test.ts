import { describe, expect, it } from 'vitest';
import { parseProductInput, parseProductEditInput } from './validation';
import { storefrontPaths } from './types';
const sample = { storefront: 'JEWELI', sku: 'J-SAMPLE', categoryId: 'jeweli-rings', slug: 'sample-ring', title: 'نمونه حلقه', body: 'شرح آزمایشی', specifications: [] };
const souvenir = { destinationSlug: 'kerman', destinationName: 'کرمان', maker: 'کارگاه محلی', originStory: 'برآمده از سنت کرمان', productionMethod: 'ساخت دستی', kind: 'HANDCRAFT', authenticityStatus: 'UNVERIFIED' };
describe('product definition validation', () => {
  it('accepts a dedicated Souvenir storefront and sends its products to the Souvenir catalog', () => {
    expect(parseProductInput({ ...sample, storefront: 'SOUVENIR_SHOP', categoryId: 'souvenir-handcrafts', souvenir }, 'IRR').storefront).toBe('SOUVENIR_SHOP');
    expect(storefrontPaths.SOUVENIR_SHOP).toBe('/fa/souvenirs');
  });
  it('requires provenance only for Souvenir products', () => {
    expect(() => parseProductInput({ ...sample, storefront: 'SOUVENIR_SHOP' }, 'IRR')).toThrow();
    expect(() => parseProductInput({ ...sample, souvenir }, 'IRR')).toThrow();
    expect(parseProductInput({ ...sample, storefront: 'SOUVENIR_SHOP', souvenir }, 'IRR').souvenir).toMatchObject({ destinationSlug: 'kerman', maker: 'کارگاه محلی' });
  });
  it('requires authenticity evidence before accepting a verified claim', () => {
    expect(() => parseProductInput({ ...sample, storefront: 'SOUVENIR_SHOP', souvenir: { ...souvenir, authenticityStatus: 'VERIFIED' } }, 'IRR')).toThrow();
  });
  it('allows food data to remain incomplete in a draft for later publication review', () => {
    expect(parseProductInput({ ...sample, storefront: 'SOUVENIR_SHOP', souvenir: { ...souvenir, kind: 'FOOD', food: { ingredients: 'خرما' } } }, 'IRR').souvenir?.food).toMatchObject({ ingredients: 'خرما' });
  });
  it('preserves integer prices beyond JavaScript safe precision with configured currency', () => {
    expect(parseProductInput({ ...sample, priceMinor: '9007199254740993' }, 'IRR')).toMatchObject({ priceMinor: '9007199254740993', currency: 'IRR' });
    expect(parseProductInput({ ...sample, priceMinor: '0' }, 'IRR')).toMatchObject({ priceMinor: '0' });
    expect(parseProductInput({ ...sample, priceMinor: '9223372036854775807' }, 'IRR')).toMatchObject({ priceMinor: '9223372036854775807' });
  });
  it.each(['-1', '1.5', '1e3', '2,000', '9223372036854775808', '01', '', 'NaN', 2000000])('rejects non-exact or unpersistable price %s', priceMinor => {
    expect(() => parseProductInput({ ...sample, priceMinor }, 'IRR')).toThrow();
  });
  it('permits omitted price and plain text descriptions without inventing commercial values', () => {
    const result = parseProductInput({ ...sample, title: '  نمونه  ', body: '<script>plain text</script>' }, 'IRR');
    expect(result).toMatchObject({ title: 'نمونه', body: '<script>plain text</script>', currency: 'IRR' });
    expect(result.priceMinor).toBeUndefined();
  });
  it.each([{ title: '' }, { slug: '../private' }, { slug: 'نام' }, { storefront: 'VIP' }, { sku: '' }, { categoryId: '' }, { currency: 'USD' }, { title: 'x'.repeat(181) }, { warranty: 'x'.repeat(2001) }])('rejects invalid definition %j', invalid => {
    expect(() => parseProductInput({ ...sample, ...invalid }, 'IRR')).toThrow();
  });
  it('rejects duplicate, oversized or excessive specifications', () => {
    for (const specifications of [[{ key: 'size', value: '1' }, { key: ' size ', value: '2' }], [{ key: 'x'.repeat(81), value: '1' }], [{ key: 'size', value: 'x'.repeat(501) }], Array.from({ length: 21 }, (_, i) => ({ key: `key${i}`, value: 'value' }))]) {
      expect(() => parseProductInput({ ...sample, specifications }, 'IRR')).toThrow();
    }
  });
  it('rejects client-supplied actors, seed markers and publication metadata', () => {
    for (const metadata of [{ actorId: 'admin' }, { seedOnly: false }, { state: 'Published' }, { publishedAt: '2026-10-12' }, { categoryName: 'forged' }]) {
      expect(() => parseProductInput({ ...sample, ...metadata }, 'IRR')).toThrow();
    }
  });
  it('accepts editable fields but rejects replacement of immutable SKU/storefront', () => {
    const edit = { categoryId: 'jeweli-rings', slug: 'new-ring', title: 'عنوان جدید', body: 'متن', specifications: [] };
    expect(parseProductEditInput(edit, 'IRR')).toMatchObject({ title: 'عنوان جدید', currency: 'IRR' });
    expect(() => parseProductEditInput({ ...edit, sku: 'CHANGED' }, 'IRR')).toThrow();
    expect(() => parseProductEditInput({ ...edit, storefront: 'TRAVEL_SHOP' }, 'IRR')).toThrow();
  });
});
