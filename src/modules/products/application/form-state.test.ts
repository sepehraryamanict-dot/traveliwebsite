import { test, expect } from 'vitest';
import { readProductForm, productFormError } from './form-state';
function data() { const form = new FormData(); for (const [key, value] of Object.entries({ storefront: 'JEWELI', sku: 'TEST-RING', categoryId: 'jeweli-rings', slug: 'test-ring', title: 'حلقه آزمون', body: 'متن آزمون', specifications: '[{"key":"جنس","value":"نمونه"}]', currency: 'USD', priceMinor: '', brand: '', warranty: '', mediaId: '' })) form.set(key, value); return form; }
test('form currency is server controlled and optional empty fields do not invent values', () => {
  expect(readProductForm(data(), 'IRR', 'create')).toMatchObject({ currency: 'IRR', sku: 'TEST-RING', specifications: [{ key: 'جنس', value: 'نمونه' }] });
  expect(readProductForm(data(), 'IRR', 'create')).not.toHaveProperty('priceMinor');
});
test('invalid decimal money becomes a field error and retains typed input', () => {
  const form = data(); form.set('priceMinor', '12.5');
  try { readProductForm(form, 'IRR', 'create'); throw new Error('expected validation'); }
  catch (error) { const state = productFormError(error, form); expect(state.code).toBe('VALIDATION'); expect(state.fieldErrors?.priceMinor).toBeDefined(); expect(state.values?.priceMinor).toBe('12.5'); }
});
test('malformed specifications become a controlled field error', () => {
  const form = data(); form.set('specifications', '{broken');
  try { readProductForm(form, 'IRR', 'create'); throw new Error('expected validation'); }
  catch (error) { const state = productFormError(error, form); expect(state.fieldErrors?.specifications).toBeDefined(); expect(state.values?.specifications).toBe('{broken'); }
});
test('conflict retains known form fields without trusting roles or immutable edit identifiers', () => {
  const form = data(); form.set('role', 'Admin');
  const state = productFormError(new Error('CONFLICT'), form);
  expect(state.code).toBe('CONFLICT'); expect(state.values?.title).toBe('حلقه آزمون'); expect(state.values?.role).toBeUndefined();
  expect(readProductForm(form, 'IRR', 'edit')).not.toHaveProperty('sku');
  expect(readProductForm(form, 'IRR', 'edit')).not.toHaveProperty('storefront');
});
test('forbidden and unexpected failures never expose internal exception messages', () => {
  expect(productFormError(new Error('FORBIDDEN'), data()).code).toBe('FORBIDDEN');
  expect(JSON.stringify(productFormError(new Error('database-secret'), data()))).not.toContain('database-secret');
});

function souvenirForm() {
  const form = data(); form.set('storefront', 'SOUVENIR_SHOP');
  for (const [key, value] of Object.entries({ destinationSlug: 'kerman', destinationName: 'کرمان', maker: 'کارگاه محلی', originStory: 'روایت مبدأ', productionMethod: 'ساخت دستی', souvenirKind: 'HANDCRAFT', authenticityStatus: 'UNVERIFIED' })) form.set(key, value);
  return form;
}
test('manager form extracts structured provenance for create and a trusted Souvenir edit', () => {
  expect(readProductForm(souvenirForm(), 'IRR', 'create')).toMatchObject({ souvenir: { destinationSlug: 'kerman', maker: 'کارگاه محلی', kind: 'HANDCRAFT' } });
  const form = souvenirForm(); form.set('storefront', 'JEWELI');
  expect(readProductForm(form, 'IRR', 'edit', 'SOUVENIR_SHOP')).toMatchObject({ souvenir: { destinationName: 'کرمان' } });
});
test('provenance validation retains typed fields and identifies the field to correct', () => {
  const form = souvenirForm(); form.set('destinationSlug', '../private');
  try { readProductForm(form, 'IRR', 'create'); throw new Error('expected validation'); }
  catch (error) { const state = productFormError(error, form); expect(state.fieldErrors?.destinationSlug).toBeDefined(); expect(state.values?.maker).toBe('کارگاه محلی'); }
});
test('incomplete food publication explains which labeling information is needed', () => {
  const state = productFormError(new Error('INCOMPLETE_FOOD_INFORMATION'), souvenirForm());
  expect(state.fieldErrors?.form?.join(' ')).toContain('حساسیت');
});
