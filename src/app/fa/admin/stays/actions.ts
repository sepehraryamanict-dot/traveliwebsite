'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../lib/auth/guards';
import { accommodationService } from '../../../../modules/accommodations/infrastructure';
import { readStayForm, stayFormError, type StayFormState } from '../../../../modules/accommodations/application/form-state';
import type { ContentState } from '../../../../modules/content/domain/workflow';
async function actor() { const user = await requireRole('Admin'); return { id: user.id, roles: user.roles.map(item => item.role) }; }
function refresh(id: string) { revalidatePath('/fa/admin/stays'); revalidatePath(`/fa/admin/stays/${id}`); }
export async function createStay(_state: StayFormState, data: FormData): Promise<StayFormState> {
  let id: string;
  try { const user = await actor(); const input = readStayForm(data); id = (await accommodationService.create(user, input)).id; }
  catch (error) { return stayFormError(error, data); }
  refresh(id); redirect(`/fa/admin/stays/${id}`);
}
export async function editStay(id: string, version: number, _state: StayFormState, data: FormData): Promise<StayFormState> {
  try { const user = await actor(); await accommodationService.edit(user, id, version, readStayForm(data)); }
  catch (error) { return stayFormError(error, data); }
  refresh(id); return { status: 'saved', message: 'پیش‌نویس ذخیره شد؛ انتشار مرحله‌ای جداگانه است.' };
}
export async function moveStay(id: string, version: number, next: ContentState, _state: StayFormState, data: FormData): Promise<StayFormState> {
  try { await accommodationService.move(await actor(), id, version, next); }
  catch (error) { return stayFormError(error, data); }
  refresh(id); return { status: 'saved', message: 'وضعیت با موفقیت تغییر کرد.' };
}
