import { expect, it } from 'vitest';
import { readStayForm, stayFormError } from './form-state';
const basic = () => { const data = new FormData(); data.set('title', 'هتل آزمون'); data.set('slug', 'test-hotel'); data.set('type', 'HOTEL'); return data; };
it('converts optional numerical fields, facilities and complete official grade without fabricating empty facts', () => {
  const data = basic(); data.set('capacity', '5'); data.append('amenities', 'WIFI'); data.append('amenities', 'PARKING');
  expect(readStayForm(data)).toMatchObject({ title: 'هتل آزمون', capacity: 5, amenities: ['WIFI', 'PARKING'], media: [] });
  expect(readStayForm(data).officialGrade).toBeUndefined();
});
it('rejects duplicate scalar values and malformed or excessive JSON', () => {
  const data = basic(); data.append('title', 'عنوان دوم'); expect(() => readStayForm(data)).toThrow();
  const other = basic(); other.set('media', '{bad'); expect(() => readStayForm(other)).toThrow();
  other.set('media', 'x'.repeat(60001)); expect(() => readStayForm(other)).toThrow();
});
it('retains entered values and gives a safe conflict message without exposing unknown errors', () => {
  expect(stayFormError(new Error('CONFLICT'), basic())).toMatchObject({ status: 'error', code: 'CONFLICT', values: { title: 'هتل آزمون' } });
  expect(JSON.stringify(stayFormError(new Error('postgresql://PRIVATE'), basic()))).not.toContain('PRIVATE');
});
