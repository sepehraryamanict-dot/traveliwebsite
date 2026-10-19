import { expect, test } from 'vitest';
import { readPageForm, pageFormError } from './page-form';
function data() { const form = new FormData(); for (const [key,value] of Object.entries({ slug:'contact', title:'تماس', body:'متن رسمی', kind:'news', locale:'en', role:'Super Admin' })) form.set(key,value); return form; }
test('page form binds canonical kind locale and only reserved slugs', () => {
  expect(readPageForm(data())).toMatchObject({ slug:'contact', kind:'page', locale:'fa' });
  const form = data(); form.set('slug','about'); expect(()=>readPageForm(form)).toThrow();
});
test('controlled errors retain only known typed fields without internal exception messages', () => {
  const form=data(); form.set('title','');
  try { readPageForm(form); throw new Error('expected'); } catch(error) { const state=pageFormError(error,form); expect(state.code).toBe('VALIDATION'); expect(state.values).toEqual({slug:'contact',title:'',body:'متن رسمی'}); expect(state.fields?.title).toBeDefined(); }
  expect(pageFormError({code:'P2002'},data()).code).toBe('DUPLICATE');
  expect(pageFormError(new Error('FORBIDDEN'),data()).code).toBe('FORBIDDEN');
  expect(pageFormError(new Error('CONFLICT'),data()).code).toBe('CONFLICT');
  expect(JSON.stringify(pageFormError(new Error('database-password'),data()))).not.toContain('database-password');
});
