import { z } from 'zod';
import { contentInput } from './service';
export type PageFormState = { status: 'idle' | 'error'; code?: 'VALIDATION' | 'DUPLICATE' | 'CONFLICT' | 'FORBIDDEN' | 'UNKNOWN'; values?: Record<string,string>; fields?: Record<string,string[] | undefined> };
export function readPageForm(data: FormData) {
  return contentInput.parse({ kind:'page', locale:'fa', slug:data.get('slug'), title:data.get('title'), body:data.get('body') });
}
export function pageFormError(error: unknown, data: FormData): PageFormState {
  const values = Object.fromEntries(['slug','title','body'].map(key => [key, typeof data.get(key) === 'string' ? data.get(key) as string : '']));
  if (error instanceof z.ZodError) return { status:'error', code:'VALIDATION', values, fields:error.flatten().fieldErrors };
  if (error instanceof Error && ['AUTH_REQUIRED','FORBIDDEN'].includes(error.message)) return { status:'error', code:'FORBIDDEN', values };
  if (error instanceof Error && error.message === 'CONFLICT') return { status:'error', code:'CONFLICT', values };
  if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return { status:'error', code:'DUPLICATE', values };
  return { status:'error', code:'UNKNOWN', values };
}
